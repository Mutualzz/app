import { Logger } from "@mutualzz/logger";
import {
  SafetyFilterError,
  safetyFilterOutcome,
  showSafetyFilterToast
} from "@utils/safetyFilter";
import { HttpException, HttpStatusCode } from "@mutualzz/types";
import { detectBrowser } from "@utils/detect";
import { formatRestError, parseXhrJson } from "@mutualzz/client";
import i18n from "@renderer/i18n";
import EventEmitter from "events";

const isElectron = !!window.api;

function createClientMeta() {
  return {
    type: isElectron ? "Desktop" : "Browser",
    os: "unknown",
    client: isElectron ? "Mutualzz Client" : detectBrowser()
  };
}

const clientMeta = createClientMeta();

if (isElectron && window.api) {
  window.api.system.getOsInfo().then((osInfo) => {
    clientMeta.os = `${osInfo.platform}-${osInfo.arch}`;
  });
}

const DEFAULT_HEADERS = {
  accept: "application/json",

  "X-Mutualzz-Client": clientMeta.client,
  "X-Mutualzz-Client-OS": clientMeta.os,
  "X-Mutualzz-Client-Type": clientMeta.type
};

const AUTH_EXEMPT_PATHS = [
  "/auth/login",
  "/auth/register",
  "auth/login",
  "auth/register",
  "/auth/discord/url",
  "auth/discord/url",
  "/auth/discord/exchange",
  "auth/discord/exchange",
  "/auth/discord/complete",
  "auth/discord/complete"
];

async function parseResponse<Data>(res: Response): Promise<Data> {
  const text = await res.text();
  if (!text) return null as Data;
  try {
    return JSON.parse(text) as Data;
  } catch {
    return { message: text.slice(0, 200) } as Data;
  }
}

function toHttpException(data: unknown, status: number): HttpException {
  const record =
    data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  const message = formatRestError(
    data,
    status
      ? i18n.t("errors.requestFailedWithStatus", { status })
      : i18n.t("errors.requestFailed")
  );
  const errors = Array.isArray(record?.errors)
    ? (record.errors as { path: string; message: string }[])
    : [];
  const safetyOutcome = safetyFilterOutcome(record?.code);
  if (safetyOutcome) {
    const safetyMessage = i18n.t(`errors.safetyFilter.${safetyOutcome}`);
    showSafetyFilterToast(safetyOutcome, safetyMessage);
    return new SafetyFilterError(status, safetyMessage, safetyOutcome);
  }
  const quota = record?.quota as { resetsAt?: unknown } | undefined;
  if (record?.code === "UPLOAD_LIMIT" && typeof quota?.resetsAt === "string")
    return new HttpException(
      status,
      i18n.t("chat:composer.uploadLimitReached", {
        time: new Date(quota.resetsAt).toLocaleTimeString(i18n.language, {
          hour: "numeric",
          minute: "2-digit"
        })
      }),
      errors
    );
  return new HttpException(status, message, errors);
}

export class REST extends EventEmitter {
  private readonly logger = new Logger({
    tag: "REST"
  });
  private headers: Record<string, string>;

  constructor() {
    super();
    this.headers = DEFAULT_HEADERS;
  }

  public static makeAPIUrl(
    path: string,
    queryParams: Record<string, any> = {}
  ) {
    const normalizedPath = path.replace(/\/{2,}/g, "/").replace(/^\/+/, "");
    const url = new URL(`${import.meta.env.VITE_API_URL}/${normalizedPath}`);
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
    return url.toString();
  }

  public static makeCDNUrl(
    path: string,
    queryParams: Record<string, any> = {}
  ) {
    const normalizedPath = path.replace(/\/{2,}/g, "/").replace(/^\/+/, "");
    const url = new URL(`${import.meta.env.VITE_CDN_URL}/${normalizedPath}`);
    Object.entries(queryParams).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
    return url.toString();
  }

  public setToken(token: string | null) {
    if (token) {
      this.headers.Authorization = token;
    } else {
      delete this.headers.Authorization;
    }
  }

  private handleUnauthorized(path: string, status: number) {
    if (status !== HttpStatusCode.Unauthorized) return;
    if (AUTH_EXEMPT_PATHS.some((exempt) => path.includes(exempt))) return;
    this.emit("unauthorized");
  }

  private async handleFetchResponse<Data>(
    path: string,
    res: Response
  ): Promise<Data> {
    if (res.status === HttpStatusCode.RateLimit) {
      this.emit("rateLimited");
    }

    this.handleUnauthorized(path, res.status);
    const data = await parseResponse<Data>(res);
    if (!res.ok) throw toHttpException(data, res.status);
    return data;
  }

  private runFormData<Data>(
    method: string,
    path: string,
    body: FormData,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {},
    msg?: any
  ): Promise<Data> {
    return new Promise((resolve, reject) => {
      const url = REST.makeAPIUrl(path, queryParams);
      this.logger.debug(`${method} ${url}; payload:`, body);
      const xhr = new XMLHttpRequest();
      if (msg) {
        msg.setAbortCallback(() => {
          this.logger.debug(`[${method}FormData]: Message called abort`);
          xhr.abort();
          reject(new Error("aborted"));
        });
        xhr.upload.addEventListener("progress", (e: ProgressEvent) =>
          msg.updateProgress(e)
        );
      }
      xhr.addEventListener("loadend", () => {
        if (xhr.status === HttpStatusCode.RateLimit) {
          this.logger.warn(`Rate limited on ${method}`, url);
          this.emit("rateLimited");
        }

        this.handleUnauthorized(path, xhr.status);
        const data = parseXhrJson(xhr.responseText || "");

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as Data);
          return;
        }

        reject(toHttpException(data, xhr.status));
      });
      xhr.open(method, url);
      Object.entries({ ...headers, ...this.headers }).forEach(
        ([key, value]) => {
          xhr.setRequestHeader(key, value);
        }
      );
      xhr.send(body);
    });
  }

  public async get<Data>(
    path: string,
    queryParams: Record<string, any> = {}
  ): Promise<Data> {
    const url = REST.makeAPIUrl(path, queryParams);
    this.logger.debug(`GET ${url}`);
    const res = await fetch(url, {
      method: "GET",
      headers: this.headers,
      mode: "cors"
    });
    return this.handleFetchResponse<Data>(path, res);
  }

  public async post<Data = unknown, Body = unknown>(
    path: string,
    body?: Body,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {}
  ): Promise<Data> {
    const url = REST.makeAPIUrl(path, queryParams);
    this.logger.debug(`POST ${url}; payload:`, body);
    const res = await fetch(url, {
      method: "POST",
      headers: {
        ...headers,
        ...this.headers,
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined,
      mode: "cors"
    });
    return this.handleFetchResponse<Data>(path, res);
  }

  public async put<Data = unknown, Body = unknown>(
    path: string,
    body?: Body,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {}
  ): Promise<Data> {
    const url = REST.makeAPIUrl(path, queryParams);
    this.logger.debug(`PUT ${url}; payload:`, body);
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        ...headers,
        ...this.headers,
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined,
      mode: "cors"
    });
    return this.handleFetchResponse<Data>(path, res);
  }

  public async putFormData<Data>(
    path: string,
    body: FormData,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {},
    msg?: any
  ): Promise<Data> {
    return this.runFormData("PUT", path, body, queryParams, headers, msg);
  }

  public async patch<Data = unknown, Body = unknown>(
    path: string,
    body?: Body,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {}
  ): Promise<Data> {
    const url = REST.makeAPIUrl(path, queryParams);
    this.logger.debug(`PATCH ${url}; payload:`, body);
    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...this.headers,
        ...headers
      },
      body: body ? JSON.stringify(body) : undefined,
      mode: "cors"
    });
    return this.handleFetchResponse<Data>(path, res);
  }

  public async getBlob(path: string): Promise<Blob> {
    const url = REST.makeAPIUrl(path);
    const response = await fetch(url, {
      method: "GET",
      headers: this.headers
    });
    if (response.status === HttpStatusCode.RateLimit) this.emit("rateLimited");
    this.handleUnauthorized(path, response.status);
    if (!response.ok)
      throw toHttpException(
        await parseResponse<unknown>(response),
        response.status
      );
    return response.blob();
  }

  public async postFormDataBlob(path: string, body: FormData): Promise<Blob> {
    const url = REST.makeAPIUrl(path);
    const response = await fetch(url, {
      method: "POST",
      headers: this.headers,
      body
    });
    if (response.status === HttpStatusCode.RateLimit) this.emit("rateLimited");
    this.handleUnauthorized(path, response.status);
    if (!response.ok)
      throw toHttpException(
        await parseResponse<unknown>(response),
        response.status
      );
    return response.blob();
  }

  public async postFormData<Data>(
    path: string,
    body: FormData,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {},
    msg?: any
  ): Promise<Data> {
    return this.runFormData("POST", path, body, queryParams, headers, msg);
  }

  public async patchFormData<Data>(
    path: string,
    body: FormData,
    queryParams: Record<string, any> = {},
    headers: Record<string, string> = {},
    msg?: any
  ): Promise<Data> {
    return this.runFormData("PATCH", path, body, queryParams, headers, msg);
  }

  public async delete<Data>(
    path: string,
    queryParams: Record<string, any> = {},
    body?: unknown,
    headers: Record<string, string> = {}
  ): Promise<Data> {
    const url = REST.makeAPIUrl(path, queryParams);
    this.logger.debug(`DELETE ${url}; payload:`, body);
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...headers,
        ...this.headers
      },
      body: body ? JSON.stringify(body) : undefined,
      mode: "cors"
    });
    return this.handleFetchResponse<Data>(path, res);
  }
}
