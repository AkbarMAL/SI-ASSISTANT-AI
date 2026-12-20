<?php

namespace Tests\Feature\AI;

use App\Services\AI\AIProviderRegistry;
use App\Services\AI\Data\AIRequest;
use App\Services\AI\Enums\AIErrorCode;
use App\Services\AI\Exceptions\AIProviderException;
use App\Services\AI\Providers\OpenAIResponsesProvider;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AIProviderRegistryTest extends TestCase
{
    public function test_registry_resolves_active_configured_provider_and_model(): void
    {
        $this->configureProvider(key: 'server-key');
        $registry = new AIProviderRegistry([new OpenAIResponsesProvider]);

        $provider = $registry->resolve(new AIRequest('openai', 'active-model', 'hello'));

        $this->assertInstanceOf(OpenAIResponsesProvider::class, $provider);
    }

    #[DataProvider('invalidSelections')]
    public function test_registry_rejects_unknown_disabled_provider_or_model(
        string $providerId,
        string $modelId,
        AIErrorCode $expectedCode,
        bool $providerActive,
    ): void {
        $this->configureProvider(key: 'server-key', active: $providerActive);
        $registry = new AIProviderRegistry([new OpenAIResponsesProvider]);

        try {
            $registry->resolve(new AIRequest($providerId, $modelId, 'hello'));
            $this->fail('The invalid provider or model should be rejected.');
        } catch (AIProviderException $exception) {
            $this->assertSame($expectedCode, $exception->errorCode);
        }
    }

    public static function invalidSelections(): array
    {
        return [
            'unknown provider' => ['unknown', 'active-model', AIErrorCode::UnsupportedProvider, true],
            'inactive provider' => ['openai', 'active-model', AIErrorCode::UnsupportedProvider, false],
            'unknown model' => ['openai', 'unknown-model', AIErrorCode::UnsupportedModel, true],
            'inactive model' => ['openai', 'inactive-model', AIErrorCode::UnsupportedModel, true],
        ];
    }

    public function test_registry_reports_missing_api_key_without_making_a_request(): void
    {
        $this->configureProvider(key: null);
        $registry = new AIProviderRegistry([new OpenAIResponsesProvider]);

        try {
            $registry->resolve(new AIRequest('openai', 'active-model', 'hello'));
            $this->fail('A provider without an API key should be rejected.');
        } catch (AIProviderException $exception) {
            $this->assertSame(AIErrorCode::ConfigurationMissing, $exception->errorCode);
        }
    }

    private function configureProvider(?string $key, bool $active = true): void
    {
        config([
            'services.openai.key' => $key,
            'ai.providers.openai.active' => $active,
            'ai.providers.openai.models' => [
                'active-model' => ['active' => true, 'name' => 'Active model'],
                'inactive-model' => ['active' => false, 'name' => 'Inactive model'],
            ],
        ]);
    }
}
