# git-switch-profiles

A simple Node.js CLI tool to quickly switch between multiple Git user profiles (name and email) for different projects or global use.

## Features
- Switch between predefined Git profiles (e.g., work, personal)
- Set profile for current repository or globally
- Easily extend with more profiles

## Usage

```
node index.js <profile> [--global]
```

- `<profile>`: The key of the profile to switch to (e.g., `work`, `personal`)
- `--global`: (Optional) Apply the profile globally

### Examples

Switch to the `work` profile for the current repository:
```
node index.js work
```

Switch to the `personal` profile globally:
```
node index.js personal --global
```

## Managing Profiles
Profiles are now loaded from an external `git-profiles.json` file in this directory.

### Example `git-profiles.json`

```json
{
  "work": { "name": "Work Guy", "email": "workguy@work.com" },
  "personal": { "name": "Dude", "email": "dude@awesome.com" }
}
```

To add or edit profiles, simply update `git-profiles.json` and save the file.

## Requirements
- Node.js
- Git installed and available in your PATH

## License
MIT
