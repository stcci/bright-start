#!/usr/bin/env bash
set -euo pipefail

# AttendSys Backup Design Port Helper
# Queries the pinned backup repository ref (origin/backup or tag v1.0.0-nextjs-final / fc421207)

BACKUP_REF="${ATTENDSYS_BACKUP_REF:-origin/backup}"

# Verify the backup ref exists
if ! git rev-parse --verify "${BACKUP_REF}" >/dev/null 2>&1; then
  # Fallback to commit hash if origin/backup is not available
  if git rev-parse --verify "fc421207" >/dev/null 2>&1; then
    BACKUP_REF="fc421207"
  else
    echo "Error: Backup ref '${BACKUP_REF}' not found in local git repository." >&2
    echo "Run 'git fetch origin backup' to fetch the backup branch." >&2
    exit 1
  fi
fi

cmd="${1:-help}"

case "${cmd}" in
  list)
    prefix="${2:-src/components}"
    echo "Listing components in backup (${BACKUP_REF}:${prefix}):"
    git ls-tree -r --name-only "${BACKUP_REF}:${prefix}" | sort
    ;;

  find)
    query="${2:-}"
    if [ -z "${query}" ]; then
      echo "Usage: $0 find <pattern>" >&2
      exit 1
    fi
    echo "Searching for '${query}' in backup (${BACKUP_REF}):"
    git ls-tree -r --name-only "${BACKUP_REF}" | grep -i "${query}" || echo "No matching files found."
    ;;

  show)
    file_path="${2:-}"
    if [ -z "${file_path}" ]; then
      echo "Usage: $0 show <path/to/file>" >&2
      exit 1
    fi
    # If path doesn't start with src/, check if it exists directly or under src/components/
    if ! git cat-file -e "${BACKUP_REF}:${file_path}" 2>/dev/null; then
      if git cat-file -e "${BACKUP_REF}:src/components/${file_path}" 2>/dev/null; then
        file_path="src/components/${file_path}"
      fi
    fi
    git show "${BACKUP_REF}:${file_path}"
    ;;

  tokens)
    echo "=========================================================="
    echo " AttendSys Token Reference & Legacy Tailwind Class Mapping"
    echo "=========================================================="
    cat <<'TOKENS'
Colors:
  bg-white / bg-gray-50         -> var(--color-surface) / var(--color-canvas)
  text-gray-900                 -> var(--color-text)
  text-gray-600 / text-gray-500 -> var(--color-text-muted)
  text-gray-400                 -> var(--color-text-subtle)
  border-gray-200               -> var(--color-border)
  border-gray-300               -> var(--color-border-strong)
  bg-blue-600 / text-blue-600   -> var(--color-action) / var(--color-action-hover)
  bg-green-600 / text-green-600 -> var(--color-success) / var(--color-attendance-present)
  bg-amber-600 / text-amber-600 -> var(--color-warning) / var(--color-attendance-late)
  bg-red-600 / text-red-600     -> var(--color-danger) / var(--color-attendance-absent)

Spacing & Radius:
  p-2, m-2 (0.5rem)             -> var(--space-2)
  p-3, m-3 (0.75rem)            -> var(--space-3)
  p-4, m-4 (1rem)               -> var(--space-4)
  p-6, m-6 (1.5rem)             -> var(--space-6)
  p-8, m-8 (2rem)               -> var(--space-8)
  rounded-sm                    -> var(--radius-sm)
  rounded-md                    -> var(--radius-md)
  rounded-lg                    -> var(--radius-lg)
  rounded-xl                    -> var(--radius-xl)
  rounded-full                  -> var(--radius-full)

Typography:
  text-xs                       -> var(--text-xs)
  text-sm                       -> var(--text-sm)
  text-base                     -> var(--text-base)
  text-lg                       -> var(--text-lg)
  text-xl                       -> var(--text-xl)
  text-2xl                      -> var(--text-2xl)
  font-heading                  -> var(--font-heading)
  font-body                     -> var(--font-body)

Transitions & Shadows:
  shadow-sm / shadow            -> var(--shadow-card)
  duration-150 / duration-200   -> var(--duration-fast) / var(--duration-base)
  ease-in-out                   -> var(--ease-standard)
TOKENS
    ;;

  help|*)
    echo "AttendSys Backup Port Helper"
    echo "Usage:"
    echo "  $0 list [prefix]      List files in backup (default: src/components)"
    echo "  $0 find <pattern>     Find files matching pattern in backup"
    echo "  $0 show <path>        Print content of a file from backup"
    echo "  $0 tokens             Show legacy Tailwind to token mapping"
    ;;
esac
