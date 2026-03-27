#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_SKILL_DIR="${PROJECT_ROOT}/skills/bb-brocli"
GLOBAL_SKILL_DIR="${BB_GLOBAL_SKILL_DIR:-$HOME/.agents/skills/bb-brocli}"

if [[ ! -f "${LOCAL_SKILL_DIR}/SKILL.md" ]]; then
  echo "Local skill not found: ${LOCAL_SKILL_DIR}/SKILL.md" >&2
  exit 1
fi

mkdir -p "$(dirname "${GLOBAL_SKILL_DIR}")"
rm -rf "${GLOBAL_SKILL_DIR}"
cp -a "${LOCAL_SKILL_DIR}" "${GLOBAL_SKILL_DIR}"

echo "Pushed skill to ${GLOBAL_SKILL_DIR}"
