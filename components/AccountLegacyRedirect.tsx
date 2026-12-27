"use client";
import {useEffect} from "react";
import {useRouter} from "next/navigation";
const legacy:Record<string,string>={"#subscriptions":"/dashboard/subscriptions","#applications":"/dashboard/applications","#account":"/dashboard/profile"};
export default function AccountLegacyRedirect(){
 const router=useRouter();
 useEffect(()=>{const route=legacy[window.location.hash];if(route)router.replace(route)},[router]);
 return null;
}
