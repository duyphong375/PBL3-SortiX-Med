import net from "node:net";
import http, { IncomingMessage } from "node:http";
import { WebSocketServer, createWebSocketStream } from "ws";
import type { Aedes } from "aedes";
import { ENV } from "../config/env";

let brokerInstance: Aedes | null = null;
let tcpServer: net.Server | null = null;
let wsHttpServer: http.Server | null = null;
let wsServer: WebSocketServer | null = null;

function shouldStartEmbeddedBroker(): boolean {
  const forced = process.env.LOCAL_MQTT_ENABLED?.trim();
  if (forced === "0" || forced === "false") return false;
  if (forced === "1" || forced === "true") return true;

  const url = (ENV.MQTT_BROKER_URL || "").trim().toLowerCase();
  if (!url.startsWith("mqtt://") && !url.startsWith("ws://")) return false;
  return (
    url.includes("127.0.0.1") ||
    url.includes("localhost") ||
    url.includes("192.168.137.1") ||
    url.includes("0.0.0.0")
  );
}

export async function initLocalMqttBroker(): Promise<void> {
  if (!shouldStartEmbeddedBroker() || brokerInstance) return;

  const tcpPort = Number(process.env.LOCAL_MQTT_TCP_PORT || 1883);
  const wsPort = Number(process.env.LOCAL_MQTT_WS_PORT || 9001);

  try {
    const aedesMod = await (Function('return import("aedes")')() as Promise<{ Aedes: typeof Aedes }>);
    const aedes = await aedesMod.Aedes.createBroker();
    brokerInstance = aedes;

    aedes.on("clientError", (client, err) => {
      console.warn(`[Local MQTT Broker] Client error (${client?.id || "unknown"}): ${err.message}`);
    });
    aedes.on("connectionError", (_client, err) => {
      console.warn(`[Local MQTT Broker] Connection error: ${err.message}`);
    });

    tcpServer = net.createServer((socket) => {
      aedes.handle(socket);
    });
    tcpServer.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        console.warn(`[Local MQTT Broker] Cổng TCP ${tcpPort} đã có tiến trình khác sử dụng (giữ nguyên broker hiện có).`);
      } else {
        console.error(`[Local MQTT Broker] Lỗi TCP server:`, err.message);
      }
    });

    await new Promise<void>((resolve) => {
      tcpServer!.listen(tcpPort, "0.0.0.0", () => {
        console.log(`[Local MQTT Broker] ✅ Đang lắng nghe TCP nội bộ tại 0.0.0.0:${tcpPort} (ESP32 & AI Camera)`);
        resolve();
      });
      tcpServer!.once("error", () => resolve());
    });

    wsHttpServer = http.createServer();
    wsServer = new WebSocketServer({ server: wsHttpServer });
    wsServer.on("connection", (websocket, req) => {
      const stream = createWebSocketStream(websocket);
      aedes.handle(stream, req as IncomingMessage);
    });
    wsHttpServer.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        console.warn(`[Local MQTT Broker] Cổng WebSocket ${wsPort} đã có tiến trình khác sử dụng.`);
      } else {
        console.error(`[Local MQTT Broker] Lỗi WebSocket server:`, err.message);
      }
    });

    await new Promise<void>((resolve) => {
      wsHttpServer!.listen(wsPort, "0.0.0.0", () => {
        console.log(`[Local MQTT Broker] ✅ Đang lắng nghe WebSocket tại ws://0.0.0.0:${wsPort} (Web Dashboard)`);
        resolve();
      });
      wsHttpServer!.once("error", () => resolve());
    });
  } catch (err) {
    console.error("[Local MQTT Broker] Không thể khởi tạo broker nội bộ:", err);
  }
}

export function shutdownLocalMqttBroker(): void {
  try {
    wsServer?.close();
    wsServer = null;
  } catch {}
  try {
    wsHttpServer?.close();
    wsHttpServer = null;
  } catch {}
  try {
    tcpServer?.close();
    tcpServer = null;
  } catch {}
  try {
    brokerInstance?.close();
    brokerInstance = null;
  } catch {}
}
