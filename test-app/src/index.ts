import styles from "./styles.module.scss";
import "./global.scss";

declare global {
  interface Window {
    _env_?: Record<string, string>;
  }
  // Injected by makeSassBlock's DefinePlugin when tokenMap is provided.
  const TOKENS: { brand: string };
}

function render(): void {
  const root = document.createElement("main");
  root.className = styles["app"] ?? "";

  const heading = document.createElement("h1");
  heading.textContent = `Hello from ${TOKENS.brand}`;

  const envDump = document.createElement("pre");
  envDump.id = "env";
  envDump.textContent = JSON.stringify(window._env_ ?? {}, null, 2);

  root.append(heading, envDump);
  document.body.append(root);
}

render();
