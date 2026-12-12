## Sub-features
Book search entry, mood recommendations and library availability.

## How to get to it (user POV)
Use Search from the main navigation, or click 도서관 찾기 on a recommended book.

## Driving it with HTTP and the browser
`npm run verify:smoke` checks search and library entry screens. Live mode probes the homepage and the Seoul lookup for 비 그친 오후의 헌책방. For UI changes, click the book card, choose a district, submit, and observe selected book, region and library status.

## Gotchas
The legacy Aladin search API may return a service error. Record the observed error and distinguish it from zero matches. Live library availability depends on Supabase/Aladin/정보나루 and the configured environment.
