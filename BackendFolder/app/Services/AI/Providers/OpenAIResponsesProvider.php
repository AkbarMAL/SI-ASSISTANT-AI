<?php

namespace App\Services\AI\Providers;

use App\Services\AI\Contracts\AIProvider;
use App\Services\AI\Data\AIRequest;
use App\Services\AI\Data\AIResponse;
use App\Services\AI\Data\AIUsage;
use App\Services\AI\Enums\AIErrorCode;
use App\Services\AI\Exceptions\AIProviderException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;

final class OpenAIResponsesProvider implements AIProvider
{
    public function providerId(): string
    {
        return 'openai';
    }

    public function isConfigured(): bool
    {
        return filled(config('services.openai.key'));
    }

    public function generate(AIRequest $request): AIResponse
    {
        $apiKey = config('services.openai.key');

        if (! is_string($apiKey) || trim($apiKey) === '') {
            throw new AIProviderException(
                AIErrorCode::ConfigurationMissing,
                'The OpenAI provider is not configured.',
                $this->providerId(),
            );
        }

        $payload = [
            'model' => $request->modelId,
            'input' => $request->input,
        ];

        if ($request->instructions !== null && $request->instructions !== '') {
            $payload['instructions'] = $request->instructions;
        }

        if ($request->maxOutputTokens !== null) {
            $payload['max_output_tokens'] = $request->maxOutputTokens;
        }

        try {
            $response = Http::baseUrl('https://api.openai.com/v1')
                ->withToken($apiKey)
                ->acceptJson()
                ->asJson()
                ->connectTimeout((int) config('ai.connect_timeout', 10))
                ->timeout((int) config('ai.request_timeout', 90))
                ->post('/responses', $payload);
        } catch (ConnectionException $exception) {
            throw new AIProviderException(
                AIErrorCode::ConnectionFailed,
                'The AI provider could not be reached.',
                $this->providerId(),
            );
        }

        if ($response->failed()) {
            throw $this->normalizeError($response);
        }

        $body = $response->json();

        if (! is_array($body)) {
            throw new AIProviderException(
                AIErrorCode::InvalidResponse,
                'The AI provider returned an invalid response.',
                $this->providerId(),
                $response->status(),
                $response->header('x-request-id'),
            );
        }

        $text = $this->extractText($body['output'] ?? null);

        if ($text === '') {
            throw new AIProviderException(
                AIErrorCode::InvalidResponse,
                'The AI provider response did not contain generated text.',
                $this->providerId(),
                $response->status(),
                $response->header('x-request-id'),
            );
        }

        $usage = is_array($body['usage'] ?? null) ? $body['usage'] : [];

        return new AIResponse(
            providerId: $this->providerId(),
            modelId: is_string($body['model'] ?? null) ? $body['model'] : $request->modelId,
            text: $text,
            providerResponseId: is_string($body['id'] ?? null) ? $body['id'] : null,
            usage: new AIUsage(
                inputTokens: $this->integerOrNull($usage['input_tokens'] ?? null),
                outputTokens: $this->integerOrNull($usage['output_tokens'] ?? null),
                totalTokens: $this->integerOrNull($usage['total_tokens'] ?? null),
            ),
        );
    }

    private function extractText(mixed $output): string
    {
        if (! is_array($output)) {
            return '';
        }

        $parts = [];

        foreach ($output as $item) {
            if (! is_array($item) || ($item['type'] ?? null) !== 'message') {
                continue;
            }

            foreach ($item['content'] ?? [] as $content) {
                if (
                    is_array($content)
                    && ($content['type'] ?? null) === 'output_text'
                    && is_string($content['text'] ?? null)
                ) {
                    $parts[] = $content['text'];
                }
            }
        }

        return trim(implode("\n", $parts));
    }

    private function normalizeError(Response $response): AIProviderException
    {
        $status = $response->status();
        [$code, $message] = match ($status) {
            401, 403 => [AIErrorCode::AuthenticationFailed, 'The AI provider rejected its server credentials.'],
            429 => [AIErrorCode::RateLimited, 'The AI provider rate limit or quota was reached.'],
            400, 422 => [AIErrorCode::InvalidRequest, 'The AI provider rejected the request.'],
            404 => [AIErrorCode::ModelUnavailable, 'The requested model is unavailable from the AI provider.'],
            408, 504 => [AIErrorCode::ConnectionFailed, 'The AI provider request timed out.'],
            default => $status >= 500
                ? [AIErrorCode::ProviderUnavailable, 'The AI provider is temporarily unavailable.']
                : [AIErrorCode::InvalidRequest, 'The AI provider could not process the request.'],
        };

        return new AIProviderException(
            $code,
            $message,
            $this->providerId(),
            $status,
            $response->header('x-request-id'),
        );
    }

    private function integerOrNull(mixed $value): ?int
    {
        return is_int($value) ? $value : null;
    }
}
