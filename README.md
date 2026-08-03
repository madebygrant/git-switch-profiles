# git-switch-profiles

A simple Node.js CLI tool to quickly switch between multiple Git user profiles (name and email) for different projects or global use.

## Features
- Switch between predefined Git profiles (e.g., work, personal)
- Set profile for current repository or globally
- Validates profiles and reports what Git actually stored
- Easily extend with more profiles

## Usage

```
node git-switch-profiles.js <profile> [--global]
```

- `<profile>`: The key of the profile to switch to (e.g., `work`, `personal`)

### Options

| Option | Description |
| --- | --- |
| `--global` | Apply the profile to the global git config |
| `--local` | Apply to the current repository (default) |
| `-l`, `--list` | List available profiles and exit |
| `-h`, `--help` | Show help and exit |

### Examples

Switch to the `work` profile for the current repository:
```
node git-switch-profiles.js work
```

Switch to the `personal` profile globally:
```
node git-switch-profiles.js personal --global
```

List the profiles you have defined:
```
node git-switch-profiles.js --list
```

On success it prints the values read back from git, so you can confirm the switch:
```
✅ Switched to "work" --local → Work Guy <workguy@work.com>
```

### Running it as a command

The script has a shebang and a `bin` entry, so you can link it onto your PATH:

```
npm link
git-switch-profiles work
```

## Managing Profiles
Profiles are loaded from an external `git-profiles.json` file in this directory. That file is gitignored, so your real names and addresses stay out of version control — which also means a fresh clone has no profiles until you create one.

### Example `git-profiles.json`

```json
{
  "work": { "name": "Work Guy", "email": "workguy@work.com" },
  "personal": { "name": "Dude", "email": "dude@awesome.com" }
}
```

Each profile needs a non-empty `name` and `email` string. Values cannot start with `-`, since git would read them as options rather than values.

To add or edit profiles, update `git-profiles.json` and save the file.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Profile switched, or help/list printed |
| `1` | Bad arguments, missing/invalid profiles file, invalid profile, or a failed git command |

## Requirements
- Node.js 14 or newer
- Git installed and available in your PATH

## License
MIT
