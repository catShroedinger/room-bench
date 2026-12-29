const q=typeof location==="undefined"?"":location.search;export const OLD=/[?&]old\b/.test(q),PHONE=!OLD&&matchMedia("(pointer:coarse)").matches;
