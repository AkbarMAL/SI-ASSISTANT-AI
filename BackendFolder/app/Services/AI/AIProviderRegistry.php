<?php

namespace App\Services\AI;

use App\Services\AI\Contracts\AIProvider;
use App\Services\AI\Data\AIRequest;
use App\Services\AI\Enums\AIErrorCode;
use App\Services\AI\Exceptions\AIProviderException;

final class AIProviderRegistry
{
    /** @var array<string, AIProvider> */
    private array $providers = [];

    /** @param iterable<AIProvider> $providers */
    public function __construct(iterable $providers)
    {
        foreach ($providers as $provider) {
            $this->providers[$provider->providerId()] = $provider;
        }
    }

    /** @return array<int, array{id: string, name: string, models: array<int, array<string, mixed>>}> */
    public function catalog(): array
    {
        $catalog = [];

        foreach (config('ai.providers', []) as $providerId => $providerConfig) {
            $provider = $this->providers[$providerId] ?? null;

            if (
                ! is_array($providerConfig)
                || ! ($providerConfig['active'] ?? false)
                || ! $provider instanceof AIProvider
                || ! $provider->isConfigured()
            ) {
                continue;
            }

            $models = [];

            foreach ($providerConfig['models'] ?? [] as $modelId => $modelConfig) {
                if (! is_array($modelConfig) || ! ($modelConfig['active'] ?? false)) {
                    continue;
                }

                $models[] = [
                    'id' => (string) $modelId,
                    'name' => (string) ($modelConfig['name'] ?? $modelId),
                    'capabilities' => $modelConfig['capabilities'] ?? [],
                    'context_window' => $modelConfig['context_window'] ?? null,
                    'max_output_tokens' => $modelConfig['max_output_tokens'] ?? null,
                ];
            }

            if ($models !== []) {
                $catalog[] = [
                    'id' => (string) $providerId,
                    'name' => (string) ($providerConfig['name'] ?? $providerId),
                    'models' => $models,
                ];
            }
        }

        return $catalog;
    }

    public function resolve(AIRequest $request): AIProvider
    {
        $providerConfig = config("ai.providers.{$request->providerId}");
        $provider = $this->providers[$request->providerId] ?? null;

        if (! is_array($providerConfig) || ! ($providerConfig['active'] ?? false) || ! $provider instanceof AIProvider) {
            throw new AIProviderException(
                AIErrorCode::UnsupportedProvider,
                'The requested AI provider is not available.',
                $request->providerId,
            );
        }

        $modelConfig = $providerConfig['models'][$request->modelId] ?? null;

        if (! is_array($modelConfig) || ! ($modelConfig['active'] ?? false)) {
            throw new AIProviderException(
                AIErrorCode::UnsupportedModel,
                'The requested AI model is not available.',
                $request->providerId,
            );
        }

        if (! $provider->isConfigured()) {
            throw new AIProviderException(
                AIErrorCode::ConfigurationMissing,
                'The requested AI provider is not configured.',
                $request->providerId,
            );
        }

        return $provider;
    }
}
