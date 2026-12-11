import claudeCode from "../assets/agents/claudecode-color.svg";
import codex from "../assets/agents/codex-color.svg";
import cursor from "../assets/agents/cursor.svg";
import geminiCli from "../assets/agents/geminicli-color.svg";
import opencode from "../assets/agents/opencode.svg";
import zai from "../assets/agents/zai.svg";
import { IMAGE, SLUG } from "./mode";

export const ICONS = { claudeCode, codex, cursor, geminiCli, opencode, zai };

const DOCKER = ["run", "-i", "--rm", "--pull=always", IMAGE];
const json = (value: unknown) => JSON.stringify(value);

export type Client = {
  name: string;
  icon?: string;
  // Where the line goes, shown under the command.
  where: string;
  command: string;
};

// How to add the local Docker server to each agent, in one line each.
export const CLIENTS: Client[] = [
  { name: "Claude Code", icon: claudeCode, where: "Run in your terminal", command: `claude mcp add -s user ${SLUG} -- docker ${DOCKER.join(" ")}` },
  { name: "Codex", icon: codex, where: "Run in your terminal", command: `codex mcp add ${SLUG} -- docker ${DOCKER.join(" ")}` },
  { name: "Cursor", icon: cursor, where: "Add to ~/.cursor/mcp.json", command: json({ mcpServers: { [SLUG]: { command: "docker", args: DOCKER } } }) },
  { name: "VS Code", where: "Run in your terminal", command: `code --add-mcp '${json({ name: SLUG, command: "docker", args: DOCKER })}'` },
  { name: "OpenCode", icon: opencode, where: "Add to opencode.json", command: json({ mcp: { [SLUG]: { type: "local", command: ["docker", ...DOCKER] } } }) },
];
