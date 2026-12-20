<?php

namespace Tests\Feature\AI;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AIModelCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_model_catalog_requires_authentication(): void
    {
        $this->getJson('/api/ai/models')->assertUnauthorized();
    }

    public function test_catalog_only_returns_active_configured_providers_and_models(): void
    {
        config([
            'services.openai.key' => 'test-server-key',
            'ai.providers.openai.active' => true,
            'ai.providers.openai.name' => 'OpenAI',
            'ai.providers.openai.models' => [
                'active-model' => [
                    'active' => true,
                    'name' => 'Active model',
                    'capabilities' => ['text_input' => true, 'text_output' => true],
                    'context_window' => 1000,
                    'max_output_tokens' => 100,
                ],
                'inactive-model' => [
                    'active' => false,
                    'name' => 'Inactive model',
                ],
            ],
        ]);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/ai/models')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.providers.0.id', 'openai')
            ->assertJsonPath('data.providers.0.models.0.id', 'active-model')
            ->assertJsonPath('data.providers.0.models.0.capabilities.text_input', true)
            ->assertJsonCount(1, 'data.providers')
            ->assertJsonCount(1, 'data.providers.0.models')
            ->assertDontSee('test-server-key')
            ->assertDontSee('inactive-model');
    }

    public function test_catalog_omits_inactive_providers(): void
    {
        config([
            'services.openai.key' => 'test-server-key',
            'ai.providers.openai.active' => false,
        ]);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/ai/models')
            ->assertOk()
            ->assertJsonPath('data.providers', []);
    }

    public function test_catalog_omits_unconfigured_providers(): void
    {
        config([
            'services.openai.key' => null,
            'ai.providers.openai.active' => true,
        ]);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/ai/models')
            ->assertOk()
            ->assertJsonPath('data.providers', []);
    }
}
