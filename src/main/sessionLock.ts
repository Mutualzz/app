import {
  Message,
  MessageFlag,
  Variant,
  systemBus,
  type MessageBus
} from "@jellybrick/dbus-next";

const LOGIN_NAME = "org.freedesktop.login1";
const SESSION_PATH = "/org/freedesktop/login1/session/auto";
const SESSION_INTERFACE = "org.freedesktop.login1.Session";
const PROPERTIES_INTERFACE = "org.freedesktop.DBus.Properties";
const CALL_TIMEOUT_MS = 5000;

let bus: MessageBus | null = null;

function connectedBus(): MessageBus {
  if (bus) return bus;

  const connection = systemBus();
  const forget = () => {
    if (bus === connection) bus = null;
  };
  connection.on("error", forget);
  connection.on("disconnect", forget);
  bus = connection;
  return connection;
}

export async function isSessionLocked(): Promise<boolean> {
  if (process.platform !== "linux") return false;

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const reply = await Promise.race([
      connectedBus().call(
        new Message({
          destination: LOGIN_NAME,
          path: SESSION_PATH,
          interface: PROPERTIES_INTERFACE,
          member: "Get",
          signature: "ss",
          body: [SESSION_INTERFACE, "LockedHint"],
          flags: MessageFlag.NO_AUTO_START
        })
      ),
      new Promise<null>((resolve) => {
        timeout = setTimeout(() => resolve(null), CALL_TIMEOUT_MS);
      })
    ]);
    const hint: unknown = reply?.body[0];
    return hint instanceof Variant && hint.value === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
