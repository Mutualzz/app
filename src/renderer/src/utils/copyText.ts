import { isElectron } from "@utils/index";

export const copyText = async (text: string) => {
  if (isElectron) await window.api.clipboard.write(text);
  else await navigator.clipboard.writeText(text);
};
