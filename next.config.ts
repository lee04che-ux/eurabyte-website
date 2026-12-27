import type { NextConfig } from "next";
const nextConfig: NextConfig = {
 poweredByHeader: false,
 async redirects(){
  return [{source:"/",has:[{type:"host",value:"(?<tenant>[a-z0-9][a-z0-9-]{1,61}[a-z0-9])\\.apps\\.eurabyte\\.com"}],destination:"/workspace/tenant/:tenant",permanent:false}];
 }
};
export default nextConfig;
