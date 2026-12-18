import './style.css'
import type { ReactNode } from 'react'
export const metadata={
 title:'Double Take • Find your movie match',
 description:'An anonymous dating app for movie lovers. Rate films, find people with similar taste and connect by mutual choice.',
 manifest:'/manifest.webmanifest',icons:{icon:'/icon.svg',apple:'/touch.png'},
 appleWebApp:{capable:true,title:'Double Take',statusBarStyle:'black'}
}
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#110e13'}
export default function RootLayout({children}:{children:ReactNode}){return <html lang="en"><body>{children}</body></html>}
