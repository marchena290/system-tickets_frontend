import { describe, expect, it } from "vitest"
import { extractRoleName } from "../lib/security"

function createJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url")
  return `${header}.${body}.signature`
}

describe("extractRoleName", () => {
  it("reads role from nested rol object", () => {
    expect(extractRoleName({ rol: { nombre: "SOPORTISTA" } })).toBe("soportista")
  })

  it("reads role from direct role field", () => {
    expect(extractRoleName({ role: "SUPERVISOR" })).toBe("supervisor")
  })

  it("reads role from jwt payload", () => {
    const token = createJwt({ role: "SOPORTISTA", rol: "SOPORTISTA" })
    expect(extractRoleName(token)).toBe("soportista")
  })
})