const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// Load profiles from external JSON file
const profilesPath = path.join(__dirname, "git-profiles.json");
let gitProfiles = {};
try {
  gitProfiles = JSON.parse(fs.readFileSync(profilesPath, "utf8"));
} catch (err) {
  console.error("❌ Failed to load git-profiles.json:", err.message);
  process.exit(1);
}

/**
 * Switches the git profile by updating user.name and user.email.
 * @param {string} profileKey - The profile to switch to.
 * @param {boolean} global - Whether to set the profile globally.
 */
function gitSwitchProfile(profileKey, global = false) {
  const profile = gitProfiles[profileKey];
  if (!profile) {
    console.error(`❌ Profile "${profileKey}" not found.`);
    listAvailableProfiles();
    process.exit(1);
  }

  const scope = global ? "--global" : "--local";

  // Use spawnSync to avoid shell injection
  const setName = spawnSync("git", [
    "config",
    scope,
    "user.name",
    profile.name,
  ]);
  const setEmail = spawnSync("git", [
    "config",
    scope,
    "user.email",
    profile.email,
  ]);

  if (setName.error || setEmail.error) {
    console.error("❌ Failed to switch git profile.");
    process.exit(1);
  }

  console.log(`✅ Switched to "${profileKey}" (${profile.name}) ${scope}.`);
}

/**
 * Lists available profiles.
 */
function listAvailableProfiles() {
  console.log("Available profiles:");
  Object.keys(gitProfiles).forEach((key) => {
    const { name, email } = gitProfiles[key];
    console.log(`- ${key}: ${name} <${email}>`);
  });
}

/**
 * Handles CLI arguments and invokes the profile switch.
 */
function handleCLI() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log("Usage: node index.js <profile> [--global]");
    listAvailableProfiles();
    process.exit(1);
  }
  const profileKey = args[0];
  const global = args.includes("--global");
  gitSwitchProfile(profileKey, global);
}

if (require.main === module) {
  handleCLI();
}
