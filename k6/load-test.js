import http from "k6/http"
import { check, sleep } from "k6"

const baseUrl = __ENV.API_BASE_URL || "http://127.0.0.1:5000"

export const options = {
    scenarios: {
        health: { executor: "constant-vus", vus: Number(__ENV.K6_VUS || 100), duration: "30s" }
    },
    thresholds: {
        http_req_failed: ["rate<0.05"],
        http_req_duration: ["p(95)<1500"]
    }
}

export default function () {
    const live = http.get(`${baseUrl}/health/live`)
    check(live, { "health live status is 200": (response) => response.status === 200 })
    sleep(1)
}
