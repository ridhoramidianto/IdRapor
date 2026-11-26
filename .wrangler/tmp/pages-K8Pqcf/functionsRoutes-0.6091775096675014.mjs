import { onRequestGet as __api_workspace__uid__ts_onRequestGet } from "E:\\Aplikasi\\IDRAPOR\\functions\\api\\workspace\\[uid].ts"
import { onRequestPost as __api_workspace__uid__ts_onRequestPost } from "E:\\Aplikasi\\IDRAPOR\\functions\\api\\workspace\\[uid].ts"

export const routes = [
    {
      routePath: "/api/workspace/:uid",
      mountPath: "/api/workspace",
      method: "GET",
      middlewares: [],
      modules: [__api_workspace__uid__ts_onRequestGet],
    },
  {
      routePath: "/api/workspace/:uid",
      mountPath: "/api/workspace",
      method: "POST",
      middlewares: [],
      modules: [__api_workspace__uid__ts_onRequestPost],
    },
  ]