import { fromIni, fromNodeProviderChain } from "@aws-sdk/credential-providers"
import { BedrockEmbeddings } from "@langchain/aws"
import { EmbeddingHandlerOptions } from "../../shared/embeddings"
import { EmbeddingHandler } from "../"

export class AwsBedrockEmbeddingHandler implements EmbeddingHandler {
	private options: EmbeddingHandlerOptions
	private client: BedrockEmbeddings

	constructor(options: EmbeddingHandlerOptions) {
		this.options = options
		this.client = this.createClient()
	}

	private createClient(): BedrockEmbeddings {
		const useProfile =
			(this.options.awsAuthentication === undefined && this.options.awsProfile) ||
			this.options.awsAuthentication === "profile"

		if (useProfile) {
			// Use AWS profile authentication with fromIni() provider
			const providerOptions: any = {
				ignoreCache: true, // Always fetch fresh credentials to detect file changes
			}
			if (this.options.awsProfile) {
				providerOptions.profile = this.options.awsProfile
			}

			return new BedrockEmbeddings({
				model: this.options.modelId,
				region: this.options.awsRegion,
				credentials: fromIni(providerOptions),
				maxRetries: this.options.maxRetries,
			})
		} else {
			// Use explicit credentials (access key & secret)
			return new BedrockEmbeddings({
				model: this.options.modelId,
				region: this.options.awsRegion,
				credentials: {
					accessKeyId: this.options.awsAccessKey!,
					secretAccessKey: this.options.awsSecretKey!,
					...(this.options.awsSessionToken ? { sessionToken: this.options.awsSessionToken } : {}),
				},
				maxRetries: this.options.maxRetries,
			})
		}
	}

	getClient() {
		return this.client
	}

	async validateAPIKey(): Promise<boolean> {
		try {
			await this.client.embedQuery("Test")
			return true
		} catch (error) {
			console.error("Error validating Bedrock embedding credentials: ", error)
			return false
		}
	}
}
