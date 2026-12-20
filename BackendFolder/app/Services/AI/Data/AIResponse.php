<?php

namespace App\Services\AI\Data;

final readonly class AIResponse
{
    public function __construct(
        public string $providerId,
        public string $modelId,
        public string $text,
        public ?string $providerResponseId = null,
        public ?AIUsage $usage = null,
    ) {}
}
