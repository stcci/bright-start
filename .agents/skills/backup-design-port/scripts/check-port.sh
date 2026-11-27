#!/usr/bin/env bash
set -euo pipefail

# AttendSys Ported Component Validator
# Checks that a ported component adheres to repository guidelines:
# 1. No Next.js imports or directives ('use client', next/link, next/image, etc.)
# 2. No inline Tailwind utility classes (uses CSS Modules instead)
# 3. No hardcoded colors or visual values (uses @attendsys/tokens var(--...))
# 4. Companion *.module.css file exists

target="${1:-}"

if [ -z "${target}" ]; then
  echo "Usage: $0 <path/to/Component.tsx>" >&2
  exit 1
fi

if [ ! -f "${target}" ]; then
  echo "Error: File '${target}' does not exist." >&2
  exit 1
fi

errors=0
warnings=0

echo "Checking ported component: ${target}"

# 1. Check for Next.js imports and directives
if grep -En "from ['\"]next/|'use client'|\"use client\"" "${target}"; then
  echo "FAIL: Found Next.js imports or 'use client' directives." >&2
  errors=$((errors + 1))
else
  echo "PASS: No Next.js imports or directives found."
fi

# 2. Check for companion CSS module
css_module="${target%.tsx}.module.css"
if [ -f "${css_module}" ]; then
  echo "PASS: Companion CSS module found: ${css_module}"

  # Check for hardcoded hex/rgb colors in CSS module
  if grep -En "#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(" "${css_module}" | grep -v "var("; then
    echo "WARNING: Hardcoded color values found in ${css_module}. Use tokens from @attendsys/tokens (var(--color-*))." >&2
    warnings=$((warnings + 1))
  else
    echo "PASS: No hardcoded colors found in CSS module."
  fi
else
  echo "WARNING: Companion CSS module '${css_module}' not found." >&2
  warnings=$((warnings + 1))
fi

# 3. Check for Tailwind utility string patterns in JSX className
if grep -En 'className=["'\''`][a-zA-Z0-9_ -]*(flex|grid|p-[0-9]|m-[0-9]|bg-[a-z]+|text-[a-z]+|rounded-[a-z]+)[a-zA-Z0-9_ -]*["'\''`]' "${target}" | grep -v 'styles\.'; then
  echo "WARNING: Potential inline Tailwind utility classes detected in className. Use CSS Module classes (styles.className)." >&2
  warnings=$((warnings + 1))
else
  echo "PASS: No raw Tailwind utility strings detected."
fi

echo "----------------------------------------"
if [ ${errors} -gt 0 ]; then
  echo "Result: FAILED (${errors} error(s), ${warnings} warning(s))."
  exit 1
else
  echo "Result: PASSED (0 errors, ${warnings} warning(s))."
  exit 0
fi
