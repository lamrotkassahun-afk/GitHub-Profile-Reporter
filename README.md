# GitHub-Profile-Reporter
 Task is to build a JavaScript program that automatically requests public GitHub data and generates a short, readable report for two developers.
# GitHub Profile Reporter

## About the Project

This console application fetches public GitHub profile and repository data for two developers and prints a readable summary report for each one. It uses two public GitHub REST API endpoints:

- `GET https://api.github.com/users/USERNAME` for public profile details.
- `GET https://api.github.com/users/USERNAME/repos?per_page=10&sort=updated` for up to 10 recently updated public repositories.

## Features

- Reports on two public GitHub users.
- Lists recently updated public repositories.
- Summarizes repository star counts.
- Handles missing users, rate limits, and network errors.

## Technologies Used

- JavaScript
- Node.js 22 or later
- GitHub REST API

## Week 2 Concepts Demonstrated

- **Promises:** `fetch()` and `response.json()` return promises representing asynchronous network and body-parsing work. A pending promise is in flight while awaiting the network/JSON operation; a fulfilled promise resolves with the `Response` or parsed data; a rejected promise occurs if the network request cannot complete or a custom error is thrown.
- **async/await:** `getReport()` and `runReports()` use `async` and `await` to read asynchronous code cleanly while catching errors in `try/catch`.
- **Promise.all():** Inside `getReport()`, profile and repository requests are independent, so `Promise.all()` starts both `fetch()` calls concurrently and preserves their result order `[profileResponse, reposResponse]` regardless of which finishes first.
- **try/catch/finally:** `try` runs the report fetch and formatting, `catch` handles `GitHubUserNotFoundError`, `GitHubRateLimitError`, and network failures cleanly without stack traces, and `finally` always prints `Report attempt finished.`.
- **A custom error class:** `GitHubUserNotFoundError` distinguishes a missing GitHub user (`404`) from rate limits and network failures.
- **A class with two separate instances:** `GitHubReporter` encapsulates `this.username`, `getReport()`, and `formatReport(report)`. Each `new GitHubReporter(...)` instance holds its own username independently, whereas the JSON payloads and report object returned by `getReport()` are plain objects rather than `GitHubReporter` instances.

### Alternative `.then()`, `.catch()`, and `.finally()` Example

```javascript
const sampleReporter = new GitHubReporter("lamrotkassahun-afk");

sampleReporter
  .getReport()
  .then((report) => {
    console.log(sampleReporter.formatReport(report));
  })
  .catch((error) => {
    console.error(error.message);
  })
  .finally(() => {
    console.log("Report attempt finished.");
  });