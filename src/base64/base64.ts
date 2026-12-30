export type Value = string

// Convert a Uint8Array to base64.
export function fromBytes(a:Uint8Array):Value {
 return btoa(String.fromCharCode(...a))
}

// Convert base64 string to a Uint8Array.
export function toBytes(base64:Value):Uint8Array {
 return Uint8Array.from(atob(base64), c => c.charCodeAt(0))
}
