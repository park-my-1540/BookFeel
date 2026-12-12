import { appendFile, readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const botId = 199175422;
const actionsBotId = 41898282;
const summaryMarker = "<!-- codex-pull-request-review-summary -->";
const receiptMarker = "<!-- pageplay-codex-review-receipt:v1 -->";

export function readCompletedReview(comment) {
  if (comment?.user?.id !== botId || typeof comment.body !== "string")
    return null;

  const [header, stateLine] = comment.body.split(/\r?\n/, 2);
  if (header !== summaryMarker) return null;
  const match = stateLine?.match(/^<!-- codex-review-state:v1 (\{.*\}) -->$/);
  if (!match) return null;

  let review;
  try {
    review = JSON.parse(match[1])?.code_review;
  } catch {
    return null;
  }

  if (
    review?.status !== "completed" ||
    !/^[a-f0-9]{40}$/.test(review.commit_sha ?? "") ||
    typeof review.has_any_findings !== "boolean"
  )
    return null;

  return review;
}

export async function publishReceipt({ event, dryRun, repository, api }) {
  const pr = Number(event.inputs?.pr ?? event.issue?.number);
  const commentId = Number(event.inputs?.comment ?? event.comment?.id);
  if (
    ![pr, commentId].every((value) => Number.isSafeInteger(value) && value > 0)
  ) {
    throw new Error("Invalid pull request or summary comment ID.");
  }

  if (!/^[\w.-]+\/[\w.-]+$/.test(repository))
    throw new Error("Invalid repository.");
  const root = `/repos/${repository}`;
  const commentPath = `${root}/issues/comments/${commentId}`;
  const commentsPath = `${root}/issues/${pr}/comments`;
  const summary = await api(commentPath);
  if (summary.issue_url !== `https://api.github.com${root}/issues/${pr}`) {
    throw new Error(
      "The summary does not belong to the specified pull request."
    );
  }
  const review = readCompletedReview(summary);
  if (!review) return "Skipped: no completed Codex code review.";

  const prPath = `${root}/pulls/${pr}`;
  const isCurrent = (pull) =>
    pull.state === "open" && pull.head?.sha === review.commit_sha;
  if (!isCurrent(await api(prPath)))
    return "Skipped: review is stale or PR is closed.";

  const result = review.has_any_findings
    ? "**지적 사항 있음** — Codex가 남긴 리뷰와 변경 파일의 댓글을 확인해 주세요."
    : "**지적 0건. 머지해도 좋습니다.**";
  const summaryUrl = `https://github.com/${repository}/pull/${pr}#issuecomment-${commentId}`;
  const body = [
    receiptMarker,
    "## Codex 코드 리뷰 결과",
    "",
    result,
    "",
    `검토한 커밋: \`${review.commit_sha.slice(0, 7)}\` · [Codex 리뷰 요약](${summaryUrl})`,
    "",
    "이 댓글은 Codex 리뷰 완료 상태를 전달해요. 빌드와 실행 검증은 PR의 Checks에서 확인할 수 있어요.",
  ].join("\n");

  if (dryRun) return `Dry run: would publish the following comment.\n\n${body}`;

  let previous;
  for (let page = 1; ; page++) {
    const comments = await api(`${commentsPath}?per_page=100&page=${page}`);
    previous = comments.find(
      (item) =>
        item.user?.id === actionsBotId &&
        item.body?.startsWith(receiptMarker + "\n")
    );
    if (previous || comments.length < 100) break;
  }

  if (previous?.body === body) return "Skipped: receipt is already current.";
  if (!isCurrent(await api(prPath)))
    return "Skipped: PR changed before publishing.";
  if (previous) {
    await api(`${root}/issues/comments/${previous.id}`, {
      method: "PATCH",
      body,
    });
    return "Updated the Codex review receipt.";
  }

  await api(commentsPath, { method: "POST", body });
  return "Published a separate Codex review receipt.";
}

async function main() {
  const env = process.env;
  if (!env.GH_TOKEN) throw new Error("GitHub Actions token is missing.");
  const event = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, "utf8"));

  async function api(path, options = {}) {
    const response = await fetch(`https://api.github.com${path}`, {
      method: options.method ?? "GET",
      headers: {
        Authorization: `Bearer ${env.GH_TOKEN}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body:
        options.body === undefined
          ? undefined
          : JSON.stringify({ body: options.body }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok)
      throw new Error(`GitHub API ${options.method ?? "GET"} returned HTTP ${response.status}.`);
    return response.json();
  }

  const message = await publishReceipt({
    event,
    dryRun:
      env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      event.inputs?.publish !== "true",
    repository: env.GITHUB_REPOSITORY,
    api,
  });
  console.log(message);
  if (env.GITHUB_STEP_SUMMARY)
    await appendFile(env.GITHUB_STEP_SUMMARY, message + "\n");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
