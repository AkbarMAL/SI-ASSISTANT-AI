<?php

namespace App\Services\AI\Contracts;

use App\Services\AI\Data\AIRequest;
use App\Services\AI\Data\AIResponse;

interface AIProvider
{
    public function providerId(): string;

    public function isConfigured(): bool;

    public function generate(AIRequest $request): AIResponse;
}
