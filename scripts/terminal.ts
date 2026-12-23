import { createInterface } from "node:readline/promises";

export async function ask(question: string): Promise<string> {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await terminal.question(question)).trim();
  } finally {
    terminal.close();
  }
}

/** Reads a line without showing it. */
export function askHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) {
    return Promise.reject(new Error("Run this in a terminal, so the password can be typed hidden."));
  }
  stdout.write(question);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");

  return new Promise((resolve, reject) => {
    let value = "";
    const finish = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      stdout.write("\n");
    };
    const onData = (chunk: string) => {
      if (chunk.startsWith("\u001b")) return; // Arrow keys and other escape sequences.
      for (const char of chunk) {
        if (char === "\r" || char === "\n") {
          finish();
          return resolve(value);
        }
        if (char === "\u0003") {
          finish();
          return reject(new Error("Cancelled."));
        }
        if (char === "\u007f" || char === "\b") value = [...value].slice(0, -1).join("");
        else if (char >= " ") value += char;
      }
    };
    stdin.on("data", onData);
  });
}

export async function askNewPassword(minLength: number): Promise<string> {
  const password = await askHidden(`Password (at least ${minLength} characters, hidden): `);
  if (password.length < minLength) {
    throw new Error(`The password needs at least ${minLength} characters.`);
  }
  if (password.length > 128) throw new Error("The password can be at most 128 characters.");
  if ((await askHidden("Same password again: ")) !== password) {
    throw new Error("The two passwords don't match.");
  }
  return password;
}

/** Runs a script and exits, printing only the message when it fails. */
export async function main(work: () => Promise<void>, cleanUp: () => Promise<void>) {
  try {
    await work();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Something went wrong.");
    process.exitCode = 1;
  } finally {
    await cleanUp();
  }
}
