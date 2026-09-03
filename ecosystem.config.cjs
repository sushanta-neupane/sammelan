module.exports = {
  apps: [
    {
      name: "ems-web",
      cwd: __dirname + "/apps/web",
      script: "npm",
      args: "start -- -p 3200",
      env: {
        API_URL: "https://emsapi.sushantaneupane.com.np/api",
        NEXT_PUBLIC_URL: "https://ems.sushantaneupane.com.np",
      },
    },
    {
      name: "ems-api",
      cwd: __dirname + "/apps/api",
      script: "node",
      args: "dist/index.js",
      env: {
        PORT: 4200,
      },
    },
  ],
};