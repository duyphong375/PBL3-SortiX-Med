import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "../auth/session";
import { ControlMqttConfigError, publishControlCommandServer } from "@/lib/mqttControlServer";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const authUser = getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json(
        { success: false, message: "401 Unauthorized: Vui lòng đăng nhập để gửi lệnh điều khiển" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const command = typeof body?.command === "string" ? body.command.trim() : "";
    const value = typeof body?.value === "number" && Number.isFinite(body.value) ? body.value : null;

    if (!command) {
      return NextResponse.json({ success: false, message: "Lệnh command không được để trống" }, { status: 400 });
    }

    // Lệnh nhả E-Stop yêu cầu quyền Admin
    if (command === "ESTOP_RELEASE" && authUser.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Từ chối truy cập: Chỉ Quản trị viên (Admin) mới có quyền mở khóa an toàn" },
        { status: 403 }
      );
    }

    await publishControlCommandServer({
      command,
      value,
      senderId: authUser.id,
      senderRole: authUser.role,
    });

    return NextResponse.json({
      success: true,
      message: `Lệnh '${command}' đã được gửi an toàn tới thiết bị qua server`,
      command,
    });
  } catch (err: unknown) {
    const status = err instanceof ControlMqttConfigError ? err.statusCode : 500;
    const message = err instanceof Error ? err.message : "Lỗi server khi phát lệnh điều khiển";
    return NextResponse.json({ success: false, message }, { status });
  }
}
