import { isDemo, demoJson, sampleCookie } from "../preview";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST() {
  const cookieStore = await cookies();

  if (isDemo()) {
    const response = demoJson({ success: true });
    response.cookies.set(sampleCookie, "", { path: "/", maxAge: 0 });
    return response;
  }
  // حذف Cookie
  cookieStore.set("investor_id", "", {
    path: "/",
    expires: new Date(0),
  });

  return NextResponse.json({ success: true });
}
