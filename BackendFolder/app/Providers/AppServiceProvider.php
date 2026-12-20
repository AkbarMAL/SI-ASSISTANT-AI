<?php

namespace App\Providers;

use App\Services\AI\AIProviderRegistry;
use App\Services\AI\Providers\OpenAIResponsesProvider;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(OpenAIResponsesProvider::class);
        $this->app->tag([OpenAIResponsesProvider::class], 'ai.providers');

        $this->app->singleton(AIProviderRegistry::class, function ($app): AIProviderRegistry {
            return new AIProviderRegistry($app->tagged('ai.providers'));
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
