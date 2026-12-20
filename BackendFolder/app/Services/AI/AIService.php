<?php

namespace App\Services\AI;

use App\Services\AI\Data\AIRequest;
use App\Services\AI\Data\AIResponse;

final class AIService
{
    public function __construct(private readonly AIProviderRegistry $registry) {}

    public function generate(AIRequest $request): AIResponse
    {
        return $this->registry->resolve($request)->generate($request);
    }
}
