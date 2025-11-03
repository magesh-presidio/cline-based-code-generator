/**
 * Unit Tests for Authentication Encoder Utility
 *
 * Tests for BBT-1 fix: User authentication fails with special characters in password
 *
 * These tests verify that the authentication encoder properly handles passwords
 * with special characters, preventing the truncation and corruption issues
 * described in JIRA ticket BBT-1.
 */

import { expect } from "chai"
import {
	AuthEncodingError,
	decodePassword,
	encodeCredentials,
	encodePassword,
	isAlreadyEncoded,
	safeEncodePassword,
} from "./auth-encoder"

describe("Authentication Encoder - BBT-1 Fix", () => {
	describe("encodePassword", () => {
		it("should encode password with @ symbol (primary BBT-1 issue)", () => {
			const password = "P@ssw0rd#123"
			const encoded = encodePassword(password)

			// @ should be encoded as %40
			expect(encoded).to.include("%40")
			// # should be encoded as %23
			expect(encoded).to.include("%23")
			// Should not contain the raw special characters
			expect(encoded).to.not.include("@")
			expect(encoded).to.not.include("#")
		})

		it("should encode password with hash symbol", () => {
			const password = "test#password"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("test%23password")
			expect(encoded).to.not.include("#")
		})

		it("should encode password with dollar sign", () => {
			const password = "pa$$word"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("pa%24%24word")
			expect(encoded).to.not.include("$")
		})

		it("should encode password with percent symbol", () => {
			const password = "pass%word"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("pass%25word")
			// Original % should be escaped as %25
			expect(encoded).to.not.equal("pass%word")
		})

		it("should encode password with ampersand", () => {
			const password = "pass&word"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("pass%26word")
			expect(encoded).to.not.include("&")
		})

		it("should encode password with plus sign", () => {
			const password = "pass+word"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("pass%2Bword")
			expect(encoded).to.not.include("+")
		})

		it("should encode password with equals sign", () => {
			const password = "pass=word"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("pass%3Dword")
			expect(encoded).to.not.include("=")
		})

		it("should encode password with multiple special characters", () => {
			const password = "P@ss&w0rd#123$test%"
			const encoded = encodePassword(password)

			// Verify all special characters are encoded
			expect(encoded).to.include("%40") // @
			expect(encoded).to.include("%26") // &
			expect(encoded).to.include("%23") // #
			expect(encoded).to.include("%24") // $
			expect(encoded).to.include("%25") // %

			// Verify original special characters are not present (except % which is part of encoding)
			expect(encoded).to.not.include("@")
			expect(encoded).to.not.include("&")
			expect(encoded).to.not.include("#")
			expect(encoded).to.not.include("$")
		})

		it("should handle empty string", () => {
			const password = ""
			const encoded = encodePassword(password)

			expect(encoded).to.equal("")
		})

		it("should handle password with no special characters", () => {
			const password = "SimplePassword123"
			const encoded = encodePassword(password)

			expect(encoded).to.equal("SimplePassword123")
		})

		it("should handle password with spaces", () => {
			const password = "pass word"
			const encoded = encodePassword(password)

			// Spaces should be encoded as %20
			expect(encoded).to.equal("pass%20word")
			expect(encoded).to.not.include(" ")
		})

		it("should handle Unicode characters", () => {
			const password = "pássword™"
			const encoded = encodePassword(password)

			// Should properly encode Unicode characters
			expect(encoded).to.include("%C3%A1") // á
			expect(encoded).to.include("%E2%84%A2") // ™
		})

		it("should throw error for null input", () => {
			expect(() => encodePassword(null as any)).to.throw(AuthEncodingError)
			expect(() => encodePassword(null as any)).to.throw("password cannot be null or undefined")
		})

		it("should throw error for undefined input", () => {
			expect(() => encodePassword(undefined as any)).to.throw(AuthEncodingError)
			expect(() => encodePassword(undefined as any)).to.throw("password cannot be null or undefined")
		})

		it("should throw error for non-string input", () => {
			expect(() => encodePassword(123 as any)).to.throw(AuthEncodingError)
			expect(() => encodePassword(123 as any)).to.throw("password must be a string")
		})
	})

	describe("decodePassword", () => {
		it("should decode password with encoded @ symbol", () => {
			const encoded = "P%40ssw0rd%23123"
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("P@ssw0rd#123")
		})

		it("should decode password with encoded hash", () => {
			const encoded = "test%23password"
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("test#password")
		})

		it("should decode password with encoded dollar sign", () => {
			const encoded = "pa%24%24word"
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("pa$$word")
		})

		it("should decode password with encoded ampersand", () => {
			const encoded = "pass%26word"
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("pass&word")
		})

		it("should decode password with encoded space", () => {
			const encoded = "pass%20word"
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("pass word")
		})

		it("should handle empty string", () => {
			const encoded = ""
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("")
		})

		it("should handle string with no encoded characters", () => {
			const encoded = "SimplePassword123"
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal("SimplePassword123")
		})

		it("should throw error for malformed encoded string", () => {
			const malformed = "pass%word" // Invalid encoding (% not followed by 2 hex digits)

			expect(() => decodePassword(malformed)).to.throw(AuthEncodingError)
			expect(() => decodePassword(malformed)).to.throw("malformed encoded string")
		})

		it("should throw error for null input", () => {
			expect(() => decodePassword(null as any)).to.throw(AuthEncodingError)
			expect(() => decodePassword(null as any)).to.throw("encodedPassword cannot be null or undefined")
		})

		it("should throw error for undefined input", () => {
			expect(() => decodePassword(undefined as any)).to.throw(AuthEncodingError)
		})
	})

	describe("encodePassword + decodePassword round-trip", () => {
		it("should successfully encode and decode the BBT-1 test case password", () => {
			// This is the exact password from the BBT-1 reproduction steps
			const originalPassword = "P@ssw0rd#123"
			const encoded = encodePassword(originalPassword)
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal(originalPassword)
		})

		it("should handle round-trip with all special characters", () => {
			const passwords = [
				"test@example.com",
				"pass#word",
				"pa$$word",
				"pass%word",
				"pass&word",
				"pass+word",
				"pass=word",
				"pass word",
				"P@ss&w0rd#123$!",
				"user@domain.com:P@ssw0rd#123",
			]

			passwords.forEach((password) => {
				const encoded = encodePassword(password)
				const decoded = decodePassword(encoded)
				expect(decoded).to.equal(password, `Round-trip failed for password: ${password}`)
			})
		})

		it("should preserve Unicode characters through round-trip", () => {
			const password = "pássword™€"
			const encoded = encodePassword(password)
			const decoded = decodePassword(encoded)

			expect(decoded).to.equal(password)
		})
	})

	describe("encodeCredentials", () => {
		it("should encode both username and password from BBT-1 test case", () => {
			// These are the exact credentials from the BBT-1 reproduction steps
			const username = "testuser@example.com"
			const password = "P@ssw0rd#123"

			const encoded = encodeCredentials(username, password)

			expect(encoded.username).to.include("%40") // @ encoded
			expect(encoded.password).to.include("%40") // @ encoded
			expect(encoded.password).to.include("%23") // # encoded

			// Verify decoding works
			expect(decodeURIComponent(encoded.username)).to.equal(username)
			expect(decodePassword(encoded.password)).to.equal(password)
		})

		it("should encode username with special characters", () => {
			const username = "user+tag@example.com"
			const password = "simple"

			const encoded = encodeCredentials(username, password)

			expect(encoded.username).to.include("%2B") // + encoded
			expect(encoded.username).to.include("%40") // @ encoded
		})

		it("should throw error if username is null", () => {
			expect(() => encodeCredentials(null as any, "password")).to.throw(AuthEncodingError)
		})

		it("should throw error if password is null", () => {
			expect(() => encodeCredentials("username", null as any)).to.throw(AuthEncodingError)
		})
	})

	describe("isAlreadyEncoded", () => {
		it("should detect encoded password", () => {
			const encoded = "P%40ssw0rd%23123"

			expect(isAlreadyEncoded(encoded)).to.be.true
		})

		it("should detect non-encoded password", () => {
			const plain = "P@ssw0rd#123"

			expect(isAlreadyEncoded(plain)).to.be.false
		})

		it("should handle string with no special characters", () => {
			const plain = "SimplePassword123"

			expect(isAlreadyEncoded(plain)).to.be.false
		})

		it("should handle malformed encoded string", () => {
			const malformed = "pass%word"

			expect(isAlreadyEncoded(malformed)).to.be.false
		})

		it("should handle empty string", () => {
			expect(isAlreadyEncoded("")).to.be.false
		})
	})

	describe("safeEncodePassword", () => {
		it("should encode non-encoded password", () => {
			const password = "P@ssw0rd#123"
			const encoded = safeEncodePassword(password)

			expect(encoded).to.include("%40")
			expect(encoded).to.include("%23")
		})

		it("should not double-encode already encoded password", () => {
			const alreadyEncoded = "P%40ssw0rd%23123"
			const result = safeEncodePassword(alreadyEncoded)

			// Should return the same string, not double-encoded
			expect(result).to.equal(alreadyEncoded)
			// Should not have double-encoded % (which would be %2540)
			expect(result).to.not.include("%2540")
		})

		it("should handle plain password without special characters", () => {
			const password = "SimplePassword123"
			const encoded = safeEncodePassword(password)

			expect(encoded).to.equal(password)
		})

		it("should throw error for null input", () => {
			expect(() => safeEncodePassword(null as any)).to.throw(AuthEncodingError)
		})
	})

	describe("AuthEncodingError", () => {
		it("should create error with message", () => {
			const error = new AuthEncodingError("Test error")

			expect(error).to.be.instanceof(AuthEncodingError)
			expect(error).to.be.instanceof(Error)
			expect(error.message).to.equal("Test error")
			expect(error.name).to.equal("AuthEncodingError")
		})

		it("should preserve original error", () => {
			const originalError = new Error("Original error")
			const error = new AuthEncodingError("Wrapper error", originalError)

			expect(error.originalError).to.equal(originalError)
		})

		it("should have stack trace", () => {
			const error = new AuthEncodingError("Test error")

			expect(error.stack).to.be.a("string")
			expect(error.stack).to.include("AuthEncodingError")
		})
	})

	describe("BBT-1 Regression Tests", () => {
		it("should prevent @ truncation issue from BBT-1", () => {
			// The specific issue: passwords with @ were being truncated at the @ character
			const password = "test@example.com"
			const encoded = encodePassword(password)
			const decoded = decodePassword(encoded)

			// Verify the full password is preserved, not truncated
			expect(decoded).to.equal("test@example.com")
			expect(decoded).to.have.lengthOf(16)
			expect(decoded).to.include("test")
			expect(decoded).to.include("example.com")
		})

		it("should handle the exact BBT-1 reproduction case", () => {
			// Exact scenario from BBT-1:
			// Username: testuser@example.com
			// Password: P@ssw0rd#123
			const credentials = encodeCredentials("testuser@example.com", "P@ssw0rd#123")

			// Verify encoding worked
			expect(credentials.username).to.not.include("@")
			expect(credentials.password).to.not.include("@")
			expect(credentials.password).to.not.include("#")

			// Verify decoding returns original values
			const decodedUsername = decodeURIComponent(credentials.username)
			const decodedPassword = decodePassword(credentials.password)

			expect(decodedUsername).to.equal("testuser@example.com")
			expect(decodedPassword).to.equal("P@ssw0rd#123")
		})

		it("should handle all special characters mentioned in BBT-1", () => {
			// BBT-1 mentions: @, #, $, %, &
			const testCases = [
				{ char: "@", password: "pass@word", encoded: "%40" },
				{ char: "#", password: "pass#word", encoded: "%23" },
				{ char: "$", password: "pass$word", encoded: "%24" },
				{ char: "%", password: "pass%word", encoded: "%25" },
				{ char: "&", password: "pass&word", encoded: "%26" },
			]

			testCases.forEach(({ char, password, encoded }) => {
				const result = encodePassword(password)
				const decoded = decodePassword(result)

				// Verify the character is not lost during encoding
				expect(decoded).to.equal(password, `Failed for character: ${char}`)
				// Verify the encoded form contains the expected encoding
				expect(result).to.include(encoded, `Character ${char} should be encoded as ${encoded}`)
			})
		})

		it("should work with API simulation", () => {
			// Simulate what happens in the actual authentication flow
			const username = "testuser@example.com"
			const password = "P@ssw0rd#123"

			// Step 1: Encode on client side (fix for BBT-1)
			const encodedCredentials = encodeCredentials(username, password)

			// Step 2: Simulate transmission (e.g., in URL query parameters or form body)
			const queryString = `username=${encodedCredentials.username}&password=${encodedCredentials.password}`

			// Verify the query string doesn't contain raw special characters
			expect(queryString).to.not.include("@")
			expect(queryString).to.not.include("#")

			// Step 3: Simulate server-side decoding
			const receivedUsername = decodeURIComponent(encodedCredentials.username)
			const receivedPassword = decodePassword(encodedCredentials.password)

			// Step 4: Verify authentication would work
			expect(receivedUsername).to.equal(username)
			expect(receivedPassword).to.equal(password)
		})
	})
})
