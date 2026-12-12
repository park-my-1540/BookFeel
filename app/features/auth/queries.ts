import { makeSSRClient } from "~/supa-client.server";

export const checkUsernameExists = async (
  request: Request,
  { username }: { username: string }
) => {
  const { client } = makeSSRClient(request);
  const { data, error } = await client
    .from("profiles")
    .select("*")
    .eq("username", username)
    .single();
  if (error) {
    return false;
  }
  return true;
};
