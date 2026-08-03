#!/usr/bin/env node

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const profilesPath = path.join(__dirname, "git-profiles.json");
const scriptName = path.basename(process.argv[1] || "git-switch-profiles.js");
const KNOWN_FLAGS = ["--global", "--local", "--list", "-l", "--help", "-h"];

const EXAMPLE_PROFILES = `{
  "work": { "name": "Work Guy", "email": "workguy@work.com" },
  "personal": { "name": "Dude", "email": "dude@awesome.com" }
}`;

/* Declared before the load call below, which reads EXAMPLE_PROFILES */
const gitProfiles = loadProfiles();

/**
 * Reads and validates the external profiles file.
 * @returns {Object<string, {name: string, email: string}>} The profiles map.
 */
function loadProfiles() {
  let raw;
  try {
    raw = fs.readFileSync(profilesPath, "utf8");
  } catch (err) {
    /* The file is gitignored, so a fresh clone has none — say what to create */
    if (err.code === "ENOENT") {
      console.error(`❌ No profiles file found at ${profilesPath}`);
      console.error(`\nCreate it, for example:\n\n${EXAMPLE_PROFILES}`);
    } else {
      console.error(`❌ Failed to read ${profilesPath}: ${err.message}`);
    }
    process.exit(1);
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`❌ ${profilesPath} is not valid JSON: ${err.message}`);
    process.exit(1);
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    console.error(`❌ ${profilesPath} must contain a JSON object of profiles.`);
    console.error(`\nExpected shape:\n\n${EXAMPLE_PROFILES}`);
    process.exit(1);
  }

  if (Object.keys(parsed).length === 0) {
    console.error(`❌ No profiles defined in ${profilesPath}`);
    console.error(`\nAdd one, for example:\n\n${EXAMPLE_PROFILES}`);
    process.exit(1);
  }

  return parsed;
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

  validateProfile(profileKey, profile);

  const scope = global ? "--global" : "--local";

  /* Exit on first failure so name/email can't end up half-switched */
  setConfig(scope, "user.name", profile.name);
  setConfig(scope, "user.email", profile.email);

  /* Report what git actually stored, not what we asked it to store */
  const recordedName = getConfig(scope, "user.name");
  const recordedEmail = getConfig(scope, "user.email");

  if (recordedName !== profile.name || recordedEmail !== profile.email) {
    console.error(
      `❌ Config readback mismatch: got ${recordedName} <${recordedEmail}>, ` +
        `expected ${profile.name} <${profile.email}>.`
    );
    process.exit(1);
  }

  console.log(
    `✅ Switched to "${profileKey}" ${scope} → ${recordedName} <${recordedEmail}>`
  );
}

/**
 * Ensures a profile has usable name and email strings.
 * @param {string} profileKey - The profile's key, for error messages.
 * @param {*} profile - The profile value to check.
 */
function validateProfile(profileKey, profile) {
  if (typeof profile !== "object" || Array.isArray(profile)) {
    console.error(
      `❌ Profile "${profileKey}" must be an object with "name" and "email".`
    );
    process.exit(1);
  }

  for (const field of ["name", "email"]) {
    const value = profile[field];
    if (typeof value !== "string" || value.trim() === "") {
      console.error(
        `❌ Profile "${profileKey}" needs a non-empty string "${field}".`
      );
      process.exit(1);
    }
    /* git config would read a leading dash as an option, not a value */
    if (value.startsWith("-")) {
      console.error(
        `❌ Profile "${profileKey}" ${field} cannot start with "-": ${value}`
      );
      process.exit(1);
    }
  }
}

/**
 * Sets a single git config value, exiting on failure.
 * @param {string} scope - Either --global or --local.
 * @param {string} key - The config key to set.
 * @param {string} value - The value to set.
 */
function setConfig(scope, key, value) {
  // Args array rather than a shell string, to avoid injection
  const result = spawnSync("git", ["config", scope, key, value], {
    encoding: "utf8",
  });

  /* .error only covers spawn failures; a git that runs and exits non-zero sets .status */
  if (result.error || result.status !== 0) {
    const reason = result.error
      ? result.error.message
      : result.stderr.trim() || `git exited with code ${result.status}`;
    console.error(`❌ Failed to set ${key} ${scope}: ${reason}`);
    process.exit(1);
  }
}

/**
 * Reads a git config value back.
 * @param {string} scope - Either --global or --local.
 * @param {string} key - The config key to read.
 * @returns {string} The stored value, or an empty string if unset.
 */
function getConfig(scope, key) {
  const result = spawnSync("git", ["config", scope, "--get", key], {
    encoding: "utf8",
  });
  return result.stdout ? result.stdout.trim() : "";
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
 * Prints usage information.
 */
function printUsage() {
  console.log(`Usage: node ${scriptName} <profile> [--global]

Arguments:
  <profile>       Profile key to switch to (see --list)

Options:
  --global        Apply to global git config instead of the current repo
  --local         Apply to the current repo (default)
  -l, --list      List available profiles and exit
  -h, --help      Show this help and exit`);
}

/**
 * Handles CLI arguments and invokes the profile switch.
 */
function handleCLI() {
  const args = process.argv.slice(2);
  /* Split so a bare flag isn't mistaken for the profile name */
  const flags = args.filter((arg) => arg.startsWith("-"));
  const positional = args.filter((arg) => !arg.startsWith("-"));

  const unknown = flags.filter((flag) => !KNOWN_FLAGS.includes(flag));
  if (unknown.length > 0) {
    console.error(`❌ Unknown option(s): ${unknown.join(", ")}\n`);
    printUsage();
    process.exit(1);
  }

  if (flags.includes("--help") || flags.includes("-h")) {
    printUsage();
    return;
  }

  if (flags.includes("--list") || flags.includes("-l")) {
    listAvailableProfiles();
    return;
  }

  if (flags.includes("--global") && flags.includes("--local")) {
    console.error("❌ --global and --local are mutually exclusive.");
    process.exit(1);
  }

  if (positional.length === 0) {
    printUsage();
    console.log("");
    listAvailableProfiles();
    process.exit(1);
  }

  if (positional.length > 1) {
    console.error(
      `❌ Expected one profile, got ${positional.length}: ${positional.join(", ")}`
    );
    process.exit(1);
  }

  gitSwitchProfile(positional[0], flags.includes("--global"));
}

if (require.main === module) {
  handleCLI();
}
