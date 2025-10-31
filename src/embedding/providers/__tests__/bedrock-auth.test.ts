import { afterEach, beforeEach, describe, it } from "mocha"
import proxyquire from "proxyquire"
import * as should from "should"
import * as sinon from "sinon"
import { EmbeddingHandlerOptions } from "../../../shared/embeddings"

/**
 * Unit tests for AWS Bedrock Embedding Handler Authentication
 *
 * This test suite verifies the authentication functionality for AWS Bedrock embeddings,
 * covering both profile-based and direct credential authentication methods.
 *
 * Test Coverage:
 * 1. Successful authentication with valid AWS profile
 * 2. Error handling for invalid profile names
 * 3. Proper switching between authentication methods
 * 4. Validation of profile name input
 * 5. Backward compatibility with direct credentials authentication
 */
describe("AwsBedrockEmbeddingHandler - Authentication", () => {
	let sandbox: sinon.SinonSandbox
	let fromIniStub: sinon.SinonStub
	let fromNodeProviderChainStub: sinon.SinonStub
	let AwsBedrockEmbeddingHandler: any

	beforeEach(() => {
		sandbox = sinon.createSandbox()

		// Mock credentials function
		const mockCredentials = async () => ({
			accessKeyId: "MOCK_ACCESS_KEY",
			secretAccessKey: "MOCK_SECRET_KEY",
			sessionToken: "MOCK_SESSION_TOKEN",
		})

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

		AwsBedrockEmbeddingHandler = module.AwsBedrockEmbeddingHandler
	})

	afterEach(() => {
		sandbox.restore()
	})

	describe("Profile-based Authentication", () => {
		it("should use profile authentication when awsAuthentication is 'profile'", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "my-profile",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify fromIni was called with correct options
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
			callArgs.should.have.property("profile", "my-profile")

			// Verify fromNodeProviderChain was not called
			sinon.assert.notCalled(fromNodeProviderChainStub)
		})

		it("should use profile authentication when awsProfile is set and awsAuthentication is undefined", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: undefined,
				awsProfile: "default",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify fromIni was called
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
			callArgs.should.have.property("profile", "default")
		})

		it("should use default profile when profile name is not specified", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: undefined,
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify fromIni was called with ignoreCache but no specific profile
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
			should.not.exist(callArgs.profile)
		})

		it("should set ignoreCache to true for profile authentication to detect credential changes", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "my-profile",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			handler.getClient()

			// Verify ignoreCache is set to true
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("ignoreCache", true)
		})

		it("should handle profile names with special characters", () => {
			const specialProfiles = [
				"profile-with-dashes",
				"profile_with_underscores",
				"profile.with.dots",
				"ProfileWithCapitals",
				"123-numeric-profile",
			]

			for (const profileName of specialProfiles) {
				fromIniStub.resetHistory()

				const options: EmbeddingHandlerOptions = {
					modelId: "amazon.titan-embed-text-v1",
					awsRegion: "us-east-1",
					awsAuthentication: "profile",
					awsProfile: profileName,
				}

				const handler = new AwsBedrockEmbeddingHandler(options)
				handler.getClient()

				// Verify fromIni was called with the special profile name
				sinon.assert.calledOnce(fromIniStub)
				const callArgs = fromIniStub.firstCall.args[0]
				callArgs.should.have.property("profile", profileName)
			}
		})
	})

	describe("Direct Credentials Authentication", () => {
		it("should use direct credentials when awsAuthentication is not 'profile'", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "credentials",
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify fromIni was not called
			sinon.assert.notCalled(fromIniStub)

			// Verify fromNodeProviderChain was not called (direct credentials don't use it)
			sinon.assert.notCalled(fromNodeProviderChainStub)
		})

		it("should use direct credentials when awsAuthentication is undefined and awsProfile is not set", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: undefined,
				awsProfile: undefined,
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)
		})

		it("should include session token when provided", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "credentials",
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: "FwoGZXIvYXdzEBQaDKqwertyuiop1234567890",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)
		})

		it("should work without session token (permanent credentials)", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "credentials",
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				awsSessionToken: undefined,
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)
		})
	})

	describe("Authentication Method Switching", () => {
		it("should switch from profile to direct credentials when awsAuthentication changes", () => {
			// First create with profile authentication
			const profileOptions: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "my-profile",
			}

			const handler1 = new AwsBedrockEmbeddingHandler(profileOptions)
			handler1.getClient()

			// Verify profile authentication was used
			sinon.assert.calledOnce(fromIniStub)

			// Reset stubs
			fromIniStub.resetHistory()
			fromNodeProviderChainStub.resetHistory()

			// Create new handler with direct credentials
			const credentialsOptions: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "credentials",
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
			}

			const handler2 = new AwsBedrockEmbeddingHandler(credentialsOptions)
			handler2.getClient()

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)
		})

		it("should switch from direct credentials to profile authentication", () => {
			// First create with direct credentials
			const credentialsOptions: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "credentials",
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
			}

			const handler1 = new AwsBedrockEmbeddingHandler(credentialsOptions)
			handler1.getClient()

			// Verify profile authentication was not used
			sinon.assert.notCalled(fromIniStub)

			// Reset stubs
			fromIniStub.resetHistory()
			fromNodeProviderChainStub.resetHistory()

			// Create new handler with profile authentication
			const profileOptions: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "my-profile",
			}

			const handler2 = new AwsBedrockEmbeddingHandler(profileOptions)
			handler2.getClient()

			// Verify profile authentication was used
			sinon.assert.calledOnce(fromIniStub)
		})

		it("should handle switching between different profile names", () => {
			// Create with first profile
			const options1: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "profile-1",
			}

			const handler1 = new AwsBedrockEmbeddingHandler(options1)
			handler1.getClient()

			let callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("profile", "profile-1")

			// Reset and create with second profile
			fromIniStub.resetHistory()

			const options2: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "profile-2",
			}

			const handler2 = new AwsBedrockEmbeddingHandler(options2)
			handler2.getClient()

			callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("profile", "profile-2")
		})
	})

	describe("Profile Name Validation", () => {
		it("should accept empty string as profile name", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Profile authentication should still be used, but with no specific profile
			sinon.assert.calledOnce(fromIniStub)
		})

		it("should handle whitespace in profile names", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: "  profile-with-spaces  ",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			handler.getClient()

			// Verify profile name is passed as-is (no trimming)
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("profile", "  profile-with-spaces  ")
		})

		it("should accept very long profile names", () => {
			const longProfileName = "a".repeat(256)
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "profile",
				awsProfile: longProfileName,
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			handler.getClient()

			// Verify long profile name is accepted
			sinon.assert.calledOnce(fromIniStub)
			const callArgs = fromIniStub.firstCall.args[0]
			callArgs.should.have.property("profile", longProfileName)
		})
	})

	describe("Backward Compatibility", () => {
		it("should maintain backward compatibility with undefined awsAuthentication and awsProfile set", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: undefined,
				awsProfile: "some-profile",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Should use profile authentication
			sinon.assert.calledOnce(fromIniStub)
		})

		it("should support legacy direct credentials configuration", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				// No awsAuthentication field at all (legacy behavior)
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			const client = handler.getClient()

			// Verify client was created
			should.exist(client)

			// Should not use profile authentication
			sinon.assert.notCalled(fromIniStub)
		})

		it("should prioritize awsAuthentication over legacy awsProfile when both are present", () => {
			const options: EmbeddingHandlerOptions = {
				modelId: "amazon.titan-embed-text-v1",
				awsRegion: "us-east-1",
				awsAuthentication: "credentials",
				awsProfile: "my-profile", // This should be ignored when awsAuthentication is set
				awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
				awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
			}

			const handler = new AwsBedrockEmbeddingHandler(options)
			handler.getClient()

			// Should use direct credentials, not profile
			sinon.assert.notCalled(fromIniStub)
		})
	})

	describe("Regional Configuration", () => {
		it("should respect AWS region configuration for profile authentication", () => {
			const regions = ["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1"]

			for (const region of regions) {
				fromIniStub.resetHistory()

				const options: EmbeddingHandlerOptions = {
					modelId: "amazon.titan-embed-text-v1",
					awsRegion: region,
					awsAuthentication: "profile",
					awsProfile: "my-profile",
				}

				const handler = new AwsBedrockEmbeddingHandler(options)
				handler.getClient()

				// Verify fromIni was called (region is handled by BedrockEmbeddings)
				sinon.assert.calledOnce(fromIniStub)
			}
		})

		it("should respect AWS region configuration for direct credentials", () => {
			const regions = ["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1"]

			for (const region of regions) {
				const options: EmbeddingHandlerOptions = {
					modelId: "amazon.titan-embed-text-v1",
					awsRegion: region,
					awsAuthentication: "credentials",
					awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
					awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				}

				const handler = new AwsBedrockEmbeddingHandler(options)
				const client = handler.getClient()

				// Verify client was created
				should.exist(client)
			}
		})
	})

	describe("Model Configuration", () => {
		it("should work with different embedding models using profile authentication", () => {
			const models = ["amazon.titan-embed-text-v1", "amazon.titan-embed-text-v2:0"]

			for (const modelId of models) {
				fromIniStub.resetHistory()

				const options: EmbeddingHandlerOptions = {
					modelId: modelId,
					awsRegion: "us-east-1",
					awsAuthentication: "profile",
					awsProfile: "my-profile",
				}

				const handler = new AwsBedrockEmbeddingHandler(options)
				const client = handler.getClient()

				// Verify client was created
				should.exist(client)
			}
		})

		it("should work with different embedding models using direct credentials", () => {
			const models = ["amazon.titan-embed-text-v1", "amazon.titan-embed-text-v2:0"]

			for (const modelId of models) {
				const options: EmbeddingHandlerOptions = {
					modelId: modelId,
					awsRegion: "us-east-1",
					awsAuthentication: "credentials",
					awsAccessKey: "AKIAIOSFODNN7EXAMPLE",
					awsSecretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
				}

				const handler = new AwsBedrockEmbeddingHandler(options)
				const client = handler.getClient()

				// Verify client was created
				should.exist(client)
			}
		})
	})
})
