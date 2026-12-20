<?php

namespace Tests\Feature\AI;

use App\Services\AI\Data\AIRequest;
use App\Services\AI\Enums\AIErrorCode;
use App\Services\AI\Exceptions\AIProviderException;
use App\Services\AI\Providers\OpenAIResponsesProvider;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class OpenAIResponsesProviderTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();
        config(['services.openai.key' => 'test-server-key']);
    }

    public function test_provider_sends_responses_api_request_and_normalizes_response(): void
    {
        Http::fake([
            'api.openai.com/v1/responses' => Http::response([
                'id' => 'resp_test_123',
                'model' => 'active-model',
                'output' => [
                    ['type' => 'reasoning', 'summary' => []],
                    ['type' => 'message', 'content' => [
                        ['type' => 'output_text', 'text' => 'First part'],
                        ['type' => 'output_text', 'text' => 'Second part'],
                    ]],
                ],
                'usage' => ['input_tokens' => 12, 'output_tokens' => 8, 'total_tokens' => 20],
            ], 200, ['x-request-id' => 'req_test_456']),
        ]);

        $result = (new OpenAIResponsesProvider)->generate(new AIRequest(
            providerId: 'openai',
            modelId: 'active-model',
            input: 'private prompt',
            instructions: 'Be concise',
            maxOutputTokens: 100,
        ));

        $this->assertSame('First part'."\n".'Second part', $result->text);
        $this->assertSame('resp_test_123', $result->providerResponseId);
        $this->assertSame(12, $result->usage?->inputTokens);
        $this->assertSame(8, $result->usage?->outputTokens);
        $this->assertSame(20, $result->usage?->totalTokens);

        Http::assertSent(fn (Request $request): bool => $request->method() === 'POST'
            && $request->url() === 'https://api.openai.com/v1/responses'
            && $request->hasHeader('Authorization', 'Bearer test-server-key')
            && $request['model'] === 'active-model'
            && $request['input'] === 'private prompt'
            && $request['instructions'] === 'Be concise'
            && $request['max_output_tokens'] === 100
        );
    }

    public function test_provider_normalizes_rate_limit_errors_without_exposing_provider_body(): void
    {
        Http::fake([
            'api.openai.com/v1/responses' => Http::response(['error' => ['message' => 'private upstream detail']], 429),
        ]);

        try {
            (new OpenAIResponsesProvider)->generate(new AIRequest('openai', 'active-model', 'prompt'));
            $this->fail('A rate limit response should throw a normalized exception.');
        } catch (AIProviderException $exception) {
            $this->assertSame(AIErrorCode::RateLimited, $exception->errorCode);
            $this->assertSame(429, $exception->httpStatus);
            $this->assertStringNotContainsString('private upstream detail', $exception->getMessage());
        }
    }

    public function test_provider_rejects_missing_key_before_network_access(): void
    {
        config(['services.openai.key' => null]);

        try {
            (new OpenAIResponsesProvider)->generate(new AIRequest('openai', 'active-model', 'prompt'));
            $this->fail('Missing API credentials should throw a normalized exception.');
        } catch (AIProviderException $exception) {
            $this->assertSame(AIErrorCode::ConfigurationMissing, $exception->errorCode);
        }

        Http::assertNothingSent();
    }
}
