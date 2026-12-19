import type { CapacitorConfig } from "@capacitor/cli";

const target = process.env.PA_TARGET ?? "disc-golf";
if (target !== "disc-golf" && target !== "social-games") throw new Error("Unknown PA_TARGET");
const disc = target === "disc-golf";
const config: CapacitorConfig = {
  appId: disc ? "com.playpointsystems.discgolf" : "com.playpointsystems.socialgames",
  appName: disc ? "Play Amplified: Disc Golf" : "Play Amplified: Social Games",
  webDir: "mobile/dist",
  ios: { path: `mobile/native/${target}/ios` },
  android: { path: `mobile/native/${target}/android` },
  plugins: {
    CapacitorHttp: { enabled: true },
    SplashScreen: { launchAutoHide: true, backgroundColor: "#05070b" },
    StatusBar: { style: "DARK", backgroundColor: "#05070b" },
    Keyboard: { resize: "body" },
  },
};
export default config;
