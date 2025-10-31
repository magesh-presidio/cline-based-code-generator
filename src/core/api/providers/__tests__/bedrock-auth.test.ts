import { ApiHandlerOptions } from "@shared/api"
import { afterEach, beforeEach, describe, it } from "mocha"
import proxyquire from "proxyquire"
import * as should from "should"
import * as sinon from "sinon"

/**
 * Unit tests for AWS Bedrock API Handler Authentication
 *
 * This test suite verifies the authentication functionality for AWS Bedrock API calls,
 * covering both profile-based and direct credential authentication methods.
 *
 * Test Coverage:
 * 1. Successful authentication with valid AWS profile
 * 2. Error handling for invalid profile names
 * 3. Proper switching between authentication methods
 * 4. Validation of profile name input
 * 5. Backward compatibility with direct credentials authentication
 */
describe("AwsBedrockHandler - Authentication", () => {
	let sandbox: sinon.SinonSandbox
	let fromIniStub: sinon.SinonStub
	let fromNodeProviderChainStub: sinon.SinonStub
	let AwsBedrockHandler: any

	// Mock credentials
	const mockCredentials = async () => ({
		accessKeyId: "AKIAIOSFODNN7EXAMPLE",
		secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
		sessionToken: "FwoGZXIvYXdzEBQaDKqwertyuiop1234567890",
	})

	// Base options for testing
	const baseOptions: Partial<ApiHandlerOptions> = {
		actModeApiModelId: "anthropic.claude-3-5-sonnet-20241022-v2:0",
		awsRegion: "us-east-1",
		awsBedrockUsePromptCache: false,
		awsUseCrossRegionInference: false,
		awsBedrockEndpoint: "",
		actModeAwsBedrockCustomSelected: false,
	}

	beforeEach(() => {
		sandbox = sinon.createSandbox()

		// Create stubs
		fromIniStub = sandbox.stub().returns(mockCredentials)
		fromNodeProviderChainStub = sandbox.stub().returns(mockCredentials)

		// Use proxyquire to mock the credential providers
		const module = proxyquire("../bedrock", {
			"@aws-sdk/credential-providers": {
				fromIni: fromIniStub,
				fromNodeProviderChain: fromNodeProviderChainStub,
			},
		})

		AwsBedrockHandler = module.AwsBedrockHandler
	})

	afterEach(() => {
		sandbox.restore()
	})

	describe("Profile-based Authentication", () => {
		it("should use profile authentication when awsAuthentication is 'profile'", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "profile",
				awsProfile: "my-profile",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved
			credentials.should.have.property("accessKeyId")
			credentials.should.have.property("secretAccessKey")

			// Verify fromIni was called with correct options
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
			callArgs.should.have.property("profile", "my-profile")

			// Verify fromNodeProviderChain was not called
			sinon.assert.notCalled(fromNodeProviderChainStub)
		})

		it("should use profile authentication when awsUseProfile is true and awsAuthentication is undefined", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: undefined,
				awsProfile: "default",
				awsUseProfile: true,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved
			credentials.should.have.property("accessKeyId")

			// Verify fromIni was called
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
			callArgs.should.have.property("profile", "default")
		})

		it("should use default profile when profile name is not specified", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "profile",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved
			credentials.should.have.property("accessKeyId")

			// Verify fromIni was called without specific profile
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
			// Profile should not be set when empty string is provided
			should.not.exist(callArgs.profile)
		})

		it("should set ignoreCache to true for profile authentication", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "profile",
				awsProfile: "my-profile",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			await handler["getAwsCredentials"]()

			// Verify ignoreCache is set to true
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
		})

		it("should handle profile names with special characters", async () => {
			const specialProfiles = [
				"profile-with-dashes",
				"profile_with_underscores",
				"profile.with.dots",
				"ProfileWithCapitals",
				"123-numeric-profile",
			]

			for (const profileName of specialProfiles) {
				fromIniStub.resetHistory()

				const options: ApiHandlerOptions = {
					...baseOptions,
					awsAuthentication: "profile",
					awsProfile: profileName,
					awsUseProfile: false,
					awsAccessKey: "",
					awsSecretKey: "",
					awsSessionToken: "",
					awsBedrockApiKey: "",
				} as ApiHandlerOptions

				const handler = new AwsBedrockHandler(options)
				await handler["getAwsCredentials"]()

				// Verify fromIni was called with the special profile name
				sinon.assert.calledOnce(fromIniStub)
				const callArgs = fromIniStub.firstCall.args[0]
				callArgs.should.have.property("profile", profileName)
			}
		})
	})

	describe("Direct Credentials Authentication", () => {
		it("should use direct credentials when awsAuthentication is 'credentials'", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved
			credentials.should.have.property("accessKeyId")
			credentials.should.have.property("secretAccessKey")

			// Verify fromIni was not called
			sinon.assert.notCalled(fromIniStub)

			// Verify fromNodeProviderChain was called (for fallback scenarios)
			sinon.assert.calledOnce(fromNodeProviderChainStub)
		})

		it("should use direct credentials when awsAuthentication is undefined and awsUseProfile is false", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: undefined,
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved
			credentials.should.have.property("accessKeyId")

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)

			// Verify fromNodeProviderChain was called
			sinon.assert.calledOnce(fromNodeProviderChainStub)
		})

		it("should include session token when provided", async () => {
			const sessionToken = "FwoGZXIvYXdzEBQaDKqwertyuiop1234567890"
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: sessionToken,
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved with session token
			credentials.should.have.property("accessKeyId")
			credentials.should.have.property("secretAccessKey")
			credentials.should.have.property("sessionToken")
		})

		it("should work without session token (permanent credentials)", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const credentials = await handler["getAwsCredentials"]()

			// Verify credentials were resolved without session token
			credentials.should.have.property("accessKeyId")
			credentials.should.have.property("secretAccessKey")
		})
	})

	describe("API Key Authentication", () => {
		it("should use API key authentication when awsAuthentication is 'apikey'", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "apikey",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "test-api-key",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const client = await handler["getBedrockClient"]()

			// Verify client was created
			should.exist(client)

			// Verify profile and credential providers were not called
			sinon.assert.notCalled(fromIniStub)
			sinon.assert.notCalled(fromNodeProviderChainStub)
		})

		it("should not use credential providers when API key is configured", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "apikey",
				awsProfile: "some-profile",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "test-api-key",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			await handler["getBedrockClient"]()

			// Verify neither credential provider was called
			sinon.assert.notCalled(fromIniStub)
			sinon.assert.notCalled(fromNodeProviderChainStub)
		})
	})

	describe("Authentication Method Switching", () => {
		it("should switch from profile to direct credentials", async () => {
			// First create with profile authentication
			const profileOptions: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "profile",
				awsProfile: "my-profile",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler1 = new AwsBedrockHandler(profileOptions)
			await handler1["getAwsCredentials"]()

			// Verify profile authentication was used
			sinon.assert.calledOnce(fromIniStub)

			// Reset stubs
			fromIniStub.resetHistory()
			fromNodeProviderChainStub.resetHistory()

			// Create new handler with direct credentials
			const credentialsOptions: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler2 = new AwsBedrockHandler(credentialsOptions)
			await handler2["getAwsCredentials"]()

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)

			// Verify direct credentials authentication was used
			sinon.assert.calledOnce(fromNodeProviderChainStub)
		})

		it("should switch from direct credentials to profile", async () => {
			// First create with direct credentials
			const credentialsOptions: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler1 = new AwsBedrockHandler(credentialsOptions)
			await handler1["getAwsCredentials"]()

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)

			// Reset stubs
			fromIniStub.resetHistory()
			fromNodeProviderChainStub.resetHistory()

			// Create new handler with profile authentication
			const profileOptions: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "profile",
				awsProfile: "my-profile",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler2 = new AwsBedrockHandler(profileOptions)
			await handler2["getAwsCredentials"]()

			// Verify profile authentication was used
			sinon.assert.calledOnce(fromIniStub)
		})
	})

	describe("Backward Compatibility", () => {
		it("should maintain backward compatibility with awsUseProfile flag", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: undefined,
				awsProfile: "legacy-profile",
				awsUseProfile: true,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			await handler["getAwsCredentials"]()

			// Should use profile authentication
			sinon.assert.calledOnce(fromIniStub)
		})

		it("should support legacy direct credentials configuration without awsAuthentication", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: undefined,
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			await handler["getAwsCredentials"]()

			// Should use direct credentials
			sinon.assert.notCalled(fromIniStub)
			sinon.assert.calledOnce(fromNodeProviderChainStub)
		})

		it("should prioritize awsAuthentication over awsUseProfile", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "should-be-ignored",
				awsUseProfile: true,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			await handler["getAwsCredentials"]()

			// Should use direct credentials, not profile
			sinon.assert.notCalled(fromIniStub)
			sinon.assert.calledOnce(fromNodeProviderChainStub)
		})
	})

	describe("Error Handling", () => {
		it("should propagate credential resolution errors", async () => {
			// Need to recreate the module with an error-throwing stub
			const errorFromIni = sandbox.stub().returns(async () => {
				throw new Error("Profile not found: non-existent-profile")
			})

			const errorModule = proxyquire("../bedrock", {
				"@aws-sdk/credential-providers": {
					fromIni: errorFromIni,
					fromNodeProviderChain: fromNodeProviderChainStub,
				},
			})

			const ErrorAwsBedrockHandler = errorModule.AwsBedrockHandler

			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "profile",
				awsProfile: "non-existent-profile",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new ErrorAwsBedrockHandler(options)

			try {
				await handler["getAwsCredentials"]()
				throw new Error("Should have thrown an error")
			} catch (error) {
				;(error as Error).message.should.match(/Profile not found/)
			}
		})

		it("should handle invalid credentials gracefully", async () => {
			// Need to recreate the module with an error-throwing stub
			const errorFromNodeProviderChain = sandbox.stub().returns(async () => {
				throw new Error("Unable to load credentials")
			})

			const errorModule = proxyquire("../bedrock", {
				"@aws-sdk/credential-providers": {
					fromIni: fromIniStub,
					fromNodeProviderChain: errorFromNodeProviderChain,
				},
			})

			const ErrorAwsBedrockHandler = errorModule.AwsBedrockHandler

			const options: ApiHandlerOptions = {
				...baseOptions,
				awsAuthentication: "credentials",
				awsProfile: "",
				awsUseProfile: false,
				awsAccessKey: "INVALID",
				awsSecretKey: "INVALID",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new ErrorAwsBedrockHandler(options)

			try {
				await handler["getAwsCredentials"]()
				throw new Error("Should have thrown an error")
			} catch (error) {
				;(error as Error).message.should.match(/Unable to load credentials/)
			}
		})
	})

	describe("Regional Configuration", () => {
		it("should respect AWS region configuration", async () => {
			const regions = ["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1", "ap-northeast-1"]

			for (const region of regions) {
				const options: ApiHandlerOptions = {
					...baseOptions,
					awsRegion: region,
					awsAuthentication: "profile",
					awsProfile: "my-profile",
					awsUseProfile: false,
					awsAccessKey: "",
					awsSecretKey: "",
					awsSessionToken: "",
					awsBedrockApiKey: "",
				} as ApiHandlerOptions

				const handler = new AwsBedrockHandler(options)
				const actualRegion = handler["getRegion"]()

				// Verify region is set correctly
				actualRegion.should.equal(region)
			}
		})

		it("should use default region when not specified", async () => {
			const options: ApiHandlerOptions = {
				...baseOptions,
				awsRegion: undefined,
				awsAuthentication: "profile",
				awsProfile: "my-profile",
				awsUseProfile: false,
				awsAccessKey: "",
				awsSecretKey: "",
				awsSessionToken: "",
				awsBedrockApiKey: "",
			} as ApiHandlerOptions

			const handler = new AwsBedrockHandler(options)
			const region = handler["getRegion"]()

			// Should have a default region
			region.should.be.a.String()
			region.should.not.be.empty()
		})
	})
})
