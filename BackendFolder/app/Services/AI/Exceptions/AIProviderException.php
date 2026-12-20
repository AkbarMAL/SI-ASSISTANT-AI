<?php

namespace App\Services\AI\Exceptions;

use App\Services\AI\Enums\AIErrorCode;
use RuntimeException;

final class AIProviderException extends RuntimeException
{
    public function __construct(
        public readonly AIErrorCode $errorCode,
        string $message,
        public readonly string $providerId,
        public readonly ?int $httpStatus = null,
        public readonly ?string $providerRequestId = null,
    ) {
        parent::__construct($message);
    }
}
