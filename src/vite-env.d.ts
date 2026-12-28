/**
 * LayerLoop: build-time types.
 *
 * Vite's own types, so import.meta.env type-checks, the flag the desktop build sets, and the
 * app's version.
 */

/// <reference types="vite/client" />

declare const __DESKTOP__: boolean;
/** The version in package.json, which pyproject.toml and __init__.py repeat. */
declare const __APP_VERSION__: string;
