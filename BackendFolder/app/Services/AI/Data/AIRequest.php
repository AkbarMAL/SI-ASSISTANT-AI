<?php

namespace App\Services\AI\Data;

final readonly class AIRequest
{
    public function __construct(
        public string $providerId,
        public string $modelId,
        public string $input,
        public ?string $instructions = null,
        public ?int $maxOutputTokens = null,
    ) {}
}
