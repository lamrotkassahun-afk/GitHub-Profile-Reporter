class GitHubUserNotFoundError extends Error {
  constructor(username) {
    super(`GitHub user not found: ${username}`);
    this.name = "GitHubUserNotFoundError";
    this.username = username;
  }
}

class GitHubRateLimitError extends Error {
  constructor() {
    super("GitHub rate limit reached. Try again later.");
    this.name = "GitHubRateLimitError";
  }
}

class GitHubReporter {
  constructor(username) {
    this.username = username;
  }

  #checkResponse(response) {
    const remainingHeader = response.headers.get("x-ratelimit-remaining");
    const isRateLimited =
      response.status === 403 ||
      response.status === 429 ||
      remainingHeader === "0";

    if (isRateLimited) {
      throw new GitHubRateLimitError();
    }

    if (response.status === 404) {
      throw new GitHubUserNotFoundError(this.username);
    }

    if (!response.ok) {
      throw new Error(`GitHub API request failed with status ${response.status}`);
    }
  }

  async getReport() {
    const encodedUser = encodeURIComponent(this.username);
    const profileUrl = `https://api.github.com/users/${encodedUser}`;
    const reposUrl = `https://api.github.com/users/${encodedUser}/repos?per_page=10&sort=updated`;

    const headers = {
      "User-Agent": "github-profile-reporter-node-app",
      Accept: "application/vnd.github+json",
    };

    const [profileResponse, reposResponse] = await Promise.all([
      fetch(profileUrl, { headers }),
      fetch(reposUrl, { headers }),
    ]);

    this.#checkResponse(profileResponse);
    this.#checkResponse(reposResponse);

    const [profileData, reposData] = await Promise.all([
      profileResponse.json(),
      reposResponse.json(),
    ]);

    const repositories = Array.isArray(reposData)
      ? reposData.map((repo) => ({
          name: repo.name,
          language: repo.language || "No language listed",
          stars: typeof repo.stargazers_count === "number" ? repo.stargazers_count : 0,
        }))
      : [];

    const totalStars = repositories.reduce((sum, repo) => sum + repo.stars, 0);

    let mostStarredRepo = "None";
    if (repositories.length > 0) {
      let topRepo = repositories[0];
      for (let i = 1; i < repositories.length; i++) {
        if (repositories[i].stars > topRepo.stars) {
          topRepo = repositories[i];
        }
      }
      mostStarredRepo = topRepo.name;
    }

    return {
      username: profileData.login || this.username,
      displayName: profileData.name || profileData.login || this.username,
      bio: profileData.bio || "No bio provided",
      followers: typeof profileData.followers === "number" ? profileData.followers : 0,
      publicRepos:
        typeof profileData.public_repos === "number" ? profileData.public_repos : 0,
      shownCount: repositories.length,
      repositories,
      totalStars,
      mostStarredRepo,
    };
  }

  formatReport(report) {
    const lines = [
      "============================================",
      "         GITHUB PROFILE REPORTER",
      "============================================",
      "",
      `Username: ${report.username}`,
      `Name: ${report.displayName}`,
      `Bio: ${report.bio}`,
      `Followers: ${report.followers}`,
      `Public repositories on GitHub: ${report.publicRepos}`,
      `Repositories shown: ${report.shownCount}`,
      "",
      "RECENTLY UPDATED REPOSITORIES",
      "--------------------------------------------",
      "",
    ];

    if (report.repositories.length === 0) {
      lines.push("No public repositories returned.");
    } else {
      report.repositories.forEach((repo, index) => {
        const starLabel = repo.stars === 1 ? "star" : "stars";
        lines.push(
          `${index + 1}. ${repo.name} | ${repo.language} | ${repo.stars} ${starLabel}`
        );
      });
    }

    lines.push(
      "",
      "--------------------------------------------",
      "",
      `Total stars in shown repositories: ${report.totalStars}`,
      `Most starred shown repository: ${report.mostStarredRepo}`,
      ""
    );

    return lines.join("\n");
  }
}

async function runReports(usernames) {
  const reporters = usernames.map((username) => new GitHubReporter(username));

  for (const reporter of reporters) {
    console.log(`Starting report for ${reporter.username}...`);
    try {
      const report = await reporter.getReport();
      const formatted = reporter.formatReport(report);
      console.log(formatted);
    } catch (error) {
      if (error instanceof GitHubUserNotFoundError) {
        console.log(`GitHub user not found: ${reporter.username}`);
      } else if (error instanceof GitHubRateLimitError) {
        console.log("GitHub rate limit reached. Try again later.");
      } else {
        console.log("Could not reach GitHub. Check your connection.");
      }
    } finally {
      console.log("Report attempt finished.\n");
    }
  }
}

const usernamesToCheck = ["octocat", "torvalds"];
runReports(usernamesToCheck);