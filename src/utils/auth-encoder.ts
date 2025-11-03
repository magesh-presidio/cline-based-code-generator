/**
 * Authentication Encoder Utility
 *
 * Fixes BBT-1: User authentication fails with special characters in password
 *
 * This module provides proper URL encoding/decoding for authentication credentials,
 * specifically addressing the issue where passwords containing special characters
 * (@, #, $, %, &, etc.) were being truncated or corrupted during transmission.
 *
 * The bug occurred because passwords were not properly URL-encoded before being
 * sent to the authentication API, causing characters like @ to be misinterpreted
 * as URL delimiters.
 */

/**
 * Error class for authentication encoding errors
 */
export class AuthEncodingError extends Error {
	constructor(
		message: string,
		public readonly originalError?: Error,
	) {
		super(message)
		this.name = "AuthEncodingError"
		// Maintains proper stack trace for where our error was thrown (only available on V8)
		if (Error.captureStackTrace) {
			Error.captureStackTrace(this, AuthEncodingError)
		}
	}
}

/**
 * Validates that the input is a non-null string
 * @param value - The value to validate
 * @param paramName - The parameter name for error messages
 * @throws {AuthEncodingError} If the input is invalid
 */
function validateInput(value: any, paramName: string): asserts value is string {
	if (value === null || value === undefined) {
		throw new AuthEncodingError(`${paramName} cannot be null or undefined`)
	}

	if (typeof value !== "string") {
		throw new AuthEncodingError(`${paramName} must be a string, received ${typeof value}`)
	}
}

/**
 * Encodes a password for safe transmission over HTTP
 *
 * Uses encodeURIComponent to properly encode special characters that could be
 * misinterpreted as URL delimiters or cause truncation issues.
 *
 * This fixes the BBT-1 bug where passwords containing special characters like:
 * - @ (at symbol - often truncates at this character)
 * - # (hash - interpreted as URL fragment identifier)
 * - $ (dollar sign)
 * - % (percent - could cause double encoding issues)
 * - & (ampersand - interpreted as query parameter separator)
 * - + (plus - converted to space in URLs)
 * - = (equals - interpreted as key-value separator)
 *
 * @param password - The password to encode
 * @returns The URL-encoded password safe for transmission
 * @throws {AuthEncodingError} If encoding fails or input is invalid
 *
 * @example
 * ```typescript
 * const password = "P@ssw0rd#123";
 * const encoded = encodePassword(password);
 * // Result: "P%40ssw0rd%23123"
 * ```
 */
export function encodePassword(password: string): string {
	try {
		// Validate input
		validateInput(password, "password")

		// Empty string is valid but doesn't need encoding
		if (password === "") {
			return ""
		}

		// Encode the password using encodeURIComponent
		// This properly handles all special characters
		const encoded = encodeURIComponent(password)

		// Verify that encoding produced a valid result
		if (typeof encoded !== "string") {
			throw new AuthEncodingError("Encoding failed: result is not a string")
		}

		return encoded
	} catch (error) {
		if (error instanceof AuthEncodingError) {
			throw error
		}
		throw new AuthEncodingError("Failed to encode password", error instanceof Error ? error : new Error(String(error)))
	}
}

/**
 * Decodes a URL-encoded password
 *
 * Uses decodeURIComponent to properly decode passwords that were encoded
 * for transmission. This is typically used on the server side to retrieve
 * the original password.
 *
 * @param encodedPassword - The URL-encoded password to decode
 * @returns The original decoded password
 * @throws {AuthEncodingError} If decoding fails or input is invalid
 *
 * @example
 * ```typescript
 * const encoded = "P%40ssw0rd%23123";
 * const password = decodePassword(encoded);
 * // Result: "P@ssw0rd#123"
 * ```
 */
export function decodePassword(encodedPassword: string): string {
	try {
		// Validate input
		validateInput(encodedPassword, "encodedPassword")

		// Empty string is valid but doesn't need decoding
		if (encodedPassword === "") {
			return ""
		}

		// Decode the password using decodeURIComponent
		const decoded = decodeURIComponent(encodedPassword)

		// Verify that decoding produced a valid result
		if (typeof decoded !== "string") {
			throw new AuthEncodingError("Decoding failed: result is not a string")
		}

		return decoded
	} catch (error) {
		// Check if this is a malformed URI error
		if (error instanceof URIError) {
			throw new AuthEncodingError("Failed to decode password: malformed encoded string", error)
		}
		if (error instanceof AuthEncodingError) {
			throw error
		}
		throw new AuthEncodingError("Failed to decode password", error instanceof Error ? error : new Error(String(error)))
	}
}

/**
 * Encodes authentication credentials for safe transmission
 *
 * This is a convenience function that encodes both username and password
 * for form submissions or API calls.
 *
 * @param username - The username to encode
 * @param password - The password to encode
 * @returns Object containing encoded credentials
 * @throws {AuthEncodingError} If encoding fails for either field
 *
 * @example
 * ```typescript
 * const credentials = encodeCredentials(
 *   "user@example.com",
 *   "P@ssw0rd#123"
 * );
 * // Result: {
 * //   username: "user%40example.com",
 * //   password: "P%40ssw0rd%23123"
 * // }
 * ```
 */
export function encodeCredentials(username: string, password: string): { username: string; password: string } {
	try {
		validateInput(username, "username")
		validateInput(password, "password")

		return {
			username: encodeURIComponent(username),
			password: encodePassword(password),
		}
	} catch (error) {
		if (error instanceof AuthEncodingError) {
			throw error
		}
		throw new AuthEncodingError("Failed to encode credentials", error instanceof Error ? error : new Error(String(error)))
	}
}

/**
 * Checks if a string is already URL-encoded
 *
 * This helps prevent double-encoding issues by detecting if a string
 * has already been encoded.
 *
 * @param value - The string to check
 * @returns true if the string appears to be already encoded
 *
 * @example
 * ```typescript
 * isAlreadyEncoded("P%40ssw0rd"); // true
 * isAlreadyEncoded("P@ssword");   // false
 * ```
 */
export function isAlreadyEncoded(value: string): boolean {
	try {
		validateInput(value, "value")

		// Check if the string contains encoded characters (% followed by 2 hex digits)
		const hasEncodedChars = /%[0-9A-Fa-f]{2}/.test(value)

		if (!hasEncodedChars) {
			return false
		}

		// Try to decode and re-encode - if it matches the original, it was encoded
		try {
			const decoded = decodeURIComponent(value)
			const reencoded = encodeURIComponent(decoded)
			return reencoded === value
		} catch {
			// If decoding fails, it's likely not properly encoded
			return false
		}
	} catch {
		return false
	}
}

/**
 * Safely encodes a password, checking if it's already encoded first
 *
 * This prevents double-encoding issues by checking if the password
 * is already encoded before applying encoding.
 *
 * @param password - The password to encode
 * @returns The encoded password (or original if already encoded)
 * @throws {AuthEncodingError} If encoding fails
 *
 * @example
 * ```typescript
 * const password1 = safeEncodePassword("P@ssword");    // "P%40ssword"
 * const password2 = safeEncodePassword("P%40ssword"); // "P%40ssword" (no double encoding)
 * ```
 */
export function safeEncodePassword(password: string): string {
	validateInput(password, "password")

	if (isAlreadyEncoded(password)) {
		return password
	}

	return encodePassword(password)
}
