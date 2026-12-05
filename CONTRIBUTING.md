# Contributing to Cadennce

Thank you for your interest in contributing to **Cadennce**!

## Development Workflow

1. Fork the repository and create a feature branch from `main`.
2. Keep frontend and Rust modules cleanly separated according to the project structure.
3. Run `npm run typecheck` and `npm run build` before opening a pull request.
4. For Rust changes, run `cargo fmt --check` and `cargo clippy` inside `src-tauri/`.

## Guidelines

- Keep components small, focused, and well-typed.
- Never hardcode mock metadata into production music or lyrics providers.
- Document Windows-specific API decisions (GSMTC, Win32 window styles) clearly.
- Follow the [Code of Conduct](./CODE_OF_CONDUCT.md).
