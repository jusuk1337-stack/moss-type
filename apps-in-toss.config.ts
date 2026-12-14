import { defineConfig } from "@apps-in-toss/web-framework/config";

export default defineConfig({
  // 앱인토스 콘솔에 등록하는 appName 과 반드시 같아야 합니다.
  appName: "moss-type",
  webView: {},
  permissions: [],
  webBundleDir: "dist",
});
