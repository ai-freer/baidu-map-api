#!/usr/bin/env node
/**
 * 百度地图 Web 服务 API 工具
 * 使用 SN 签名鉴权（Java URLEncoder 双重编码算法）
 */

const https = require("https");
const crypto = require("crypto");

const AK = process.env.BAIDU_MAP_AK;
const SK = process.env.BAIDU_MAP_SK;

// 模拟 Java URLEncoder.encode：保留 A-Za-z0-9*-_. 其余编码，空格→+
function javaEncode(str) {
  return Array.from(Buffer.from(str, "utf8"))
    .map((b) => {
      const c = String.fromCharCode(b);
      if (/[A-Za-z0-9*\-_.]/.test(c)) return c;
      if (b === 0x20) return "+";
      return "%" + b.toString(16).toUpperCase().padStart(2, "0");
    })
    .join("");
}

// 计算 SN：参数按 URL 中出现顺序，值先单独编码，再整体编码，最后 MD5
function calcSN(path, orderedParams) {
  if (!SK) return null;
  const queryStr = orderedParams.map(([k, v]) => `${k}=${javaEncode(v)}`).join("&");
  const wholeStr = path + "?" + queryStr + SK;
  return crypto.createHash("md5").update(javaEncode(wholeStr)).digest("hex");
}

function request(path, orderedParams) {
  return new Promise((resolve, reject) => {
    const sn = calcSN(path, orderedParams);
    const allParams = sn ? [...orderedParams, ["sn", sn]] : orderedParams;
    const query = allParams.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
    const reqUrl = `https://api.map.baidu.com${path}?${query}`;

    https
      .get(reqUrl, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error("解析响应失败: " + data));
          }
        });
      })
      .on("error", reject);
  });
}

const commands = {
  async place_search({ query, region, location, radius = 1000 }) {
    const params = [["query", query], ["output", "json"], ["ak", AK]];
    if (region) params.splice(1, 0, ["region", region]);
    if (location) {
      params.splice(1, 0, ["location", location], ["radius", String(radius)]);
    }
    const res = await request("/place/v2/search", params);
    if (res.status !== 0) throw new Error(`百度地图错误(${res.status}): ${res.message}`);
    return res.results?.slice(0, 10).map((p) => ({
      name: p.name,
      address: p.address,
      location: p.location,
      telephone: p.telephone,
    }));
  },

  async geocode({ address, city }) {
    const params = [["address", address], ["output", "json"], ["ak", AK]];
    if (city) params.splice(1, 0, ["city", city]);
    const res = await request("/geocoding/v3/", params);
    if (res.status !== 0) throw new Error(`百度地图错误(${res.status}): ${res.message}`);
    return res.result;
  },

  async reverse_geocode({ lat, lng }) {
    const params = [
      ["location", `${lat},${lng}`],
      ["coordtype", "wgs84ll"],
      ["output", "json"],
      ["ak", AK],
    ];
    const res = await request("/reverse_geocoding/v3/", params);
    if (res.status !== 0) throw new Error(`百度地图错误(${res.status}): ${res.message}`);
    return res.result;
  },

  async route_plan({ origin, destination, mode = "driving", departure_time }) {
    const endpoints = {
      driving: "/direction/v2/driving",
      walking: "/direction/v2/walking",
      transit: "/direction/v2/transit",
      riding: "/direction/v2/riding",
    };
    const path = endpoints[mode] || endpoints.driving;
    const params = [["origin", origin], ["destination", destination], ["output", "json"], ["ak", AK]];
    if (departure_time) params.push(["departure_time", String(departure_time)]);
    const res = await request(path, params);
    if (res.status !== 0) throw new Error(`百度地图错误(${res.status}): ${res.message}`);
    const route = res.result?.routes?.[0];
    if (!route) return { message: "未找到路线" };
    return {
      distance: route.distance,
      duration: route.duration,
      steps: route.steps?.slice(0, 5).map((s) => s.instruction),
    };
  },

  async weather({ district_id, location }) {
    const params = [["output", "json"], ["coord_type", "wgs84ll"], ["language", "zh_CN"], ["ak", AK]];
    if (district_id) params.unshift(["district_id", String(district_id)]);
    if (location) params.unshift(["location", location]);
    const res = await request("/weather/v1/", params);
    if (res.status !== 0) throw new Error(`百度地图错误(${res.status}): ${res.message}`);
    return res.result;
  },
};

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const params = args[1] ? JSON.parse(args[1]) : {};

  if (!AK) {
    console.error("错误: 未设置 BAIDU_MAP_AK 环境变量");
    process.exit(1);
  }

  if (!commands[cmd]) {
    console.error(`未知命令: ${cmd}`);
    console.error(`可用命令: ${Object.keys(commands).join(", ")}`);
    process.exit(1);
  }

  try {
    const result = await commands[cmd](params);
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

main();
