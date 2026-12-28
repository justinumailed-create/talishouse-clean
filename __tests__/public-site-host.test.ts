import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import {
  parsePublicSiteHost,
  publicSiteBaseDomains,
  publicSiteOrigin,
  publicSitePathFor,
  publicSiteRewritePath,
  wwwSiteOrigin,
} from "@/lib/public-site/host";

const BASES = ["tsplits.com", "localhost"];

describe("parsePublicSiteHost", () => {
  it("reads the FAST Code from <code>.tsplits.com", () => {
    expect(parsePublicSiteHost("rm22.tsplits.com", BASES)).toEqual({
      code: "rm22",
      baseDomain: "tsplits.com",
      port: "",
    });
    expect(parsePublicSiteHost("DC06.Tsplits.com", BASES)?.code).toBe("dc06");
    expect(parsePublicSiteHost("lrg1.tsplits.com", BASES)?.code).toBe("lrg1");
    expect(parsePublicSiteHost("jmd03.tsplits.com:443", BASES)?.port).toBe(":443");
  });

  it("accepts a configurable base domain, including localhost with a port", () => {
    expect(parsePublicSiteHost("rm22.localhost:3101", BASES)).toEqual({
      code: "rm22",
      baseDomain: "localhost",
      port: ":3101",
    });
    expect(parsePublicSiteHost("rm22.example.org", ["example.org"])?.code).toBe("rm22");
    expect(parsePublicSiteHost("rm22.example.org", BASES)).toBeNull();
  });

  it("ignores www, the bare domain, nested hosts and non-codes", () => {
    expect(parsePublicSiteHost("www.tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost("tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost("localhost:3000", BASES)).toBeNull();
    expect(parsePublicSiteHost("a.rm22.tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost("app.tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost("rm2.tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost("abcd12.tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost("rm22.tsplits.com.evil.io", BASES)).toBeNull();
    expect(parsePublicSiteHost("rm22x.tsplits.com", BASES)).toBeNull();
    expect(parsePublicSiteHost(null, BASES)).toBeNull();
  });
});

describe("publicSiteBaseDomains", () => {
  it("reads the env list, and defaults to tsplits.com only in production", () => {
    expect(publicSiteBaseDomains({ PUBLIC_SITE_BASE_DOMAINS: "a.com, .b.org" })).toEqual(["a.com", "b.org"]);
    expect(publicSiteBaseDomains({ NODE_ENV: "production" })).toEqual(["tsplits.com"]);
    expect(publicSiteBaseDomains({ NODE_ENV: "development" })).toEqual(["tsplits.com", "localhost"]);
  });
});

describe("routes and origins", () => {
  it("rewrites / and /map, leaves other paths alone", () => {
    expect(publicSiteRewritePath("/", "RM22")).toBe("/home/rm22");
    expect(publicSiteRewritePath("/map", "rm22")).toBe("/map/rm22");
    expect(publicSiteRewritePath("/map/", "dc06")).toBe("/map/dc06");
    expect(publicSiteRewritePath("/book", "rm22")).toBeNull();
    expect(publicSiteRewritePath("/pin/abc", "rm22")).toBe("/mapsite/rm22/pin/abc");
    expect(publicSiteRewritePath("/map/rm22", "rm22")).toBeNull();
  });

  it("maps internal routes back to public paths", () => {
    expect(publicSitePathFor("/map/rm22", "rm22")).toBe("/map");
    expect(publicSitePathFor("/home/rm22", "rm22")).toBe("/");
    expect(publicSitePathFor("/home-market", "rm22")).toBeNull();
  });

  it("builds sibling and www origins", () => {
    const prod = parsePublicSiteHost("rm22.tsplits.com", BASES)!;
    expect(publicSiteOrigin(prod, "DC06")).toBe("https://dc06.tsplits.com");
    expect(wwwSiteOrigin(prod)).toBe("https://www.tsplits.com");
    const local = parsePublicSiteHost("rm22.localhost:3101", BASES)!;
    expect(publicSiteOrigin(local, "dc06", "http")).toBe("http://dc06.localhost:3101");
    expect(wwwSiteOrigin(local, "http")).toBe("http://localhost:3101");
  });
});

async function run(url: string, host: string) {
  return middleware(new NextRequest(url, { headers: { host } }));
}

describe("middleware on public hosts", () => {
  it("rewrites / to the home page and /map to the Mapsite", async () => {
    const home = await run("http://rm22.tsplits.com/", "rm22.tsplits.com");
    expect(home.headers.get("x-middleware-rewrite")).toBe("http://rm22.tsplits.com/home/rm22");
    const map = await run("http://dc06.tsplits.com/map?x=1", "dc06.tsplits.com");
    expect(map.headers.get("x-middleware-rewrite")).toBe("http://dc06.tsplits.com/map/dc06?x=1");
  });

  it("passes other paths through and sends admin to the main site", async () => {
    const other = await run("http://rm22.tsplits.com/talisbooks/fast/rm22", "rm22.tsplits.com");
    expect(other.headers.get("x-middleware-rewrite")).toBeNull();
    const admin = await run("http://rm22.tsplits.com/admin/login", "rm22.tsplits.com");
    expect(admin.headers.get("location")).toBe("https://www.tsplits.com/admin/login");
  });

  it("does not touch www or unknown hosts", async () => {
    for (const host of ["www.tsplits.com", "tsplits.com", "talishouse.vercel.app", "app.tsplits.com"]) {
      for (const path of ["/", "/map", "/home/rm22"]) {
        const res = await run("http://" + host + path, host);
        expect(res.headers.get("x-middleware-rewrite"), host + path).toBeNull();
        expect(res.headers.get("location")).toBeNull();
      }
    }
  });
});
