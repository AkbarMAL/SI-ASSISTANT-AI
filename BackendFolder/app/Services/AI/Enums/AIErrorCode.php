<?php

namespace App\Services\AI\Enums;

enum AIErrorCode: string
{
    case ConfigurationMissing = 'configuration_missing';
    case UnsupportedProvider = 'unsupported_provider';
    case UnsupportedModel = 'unsupported_model';
    case AuthenticationFailed = 'authentication_failed';
    case RateLimited = 'rate_limited';
    case InvalidRequest = 'invalid_request';
    case ModelUnavailable = 'model_unavailable';
    case ProviderUnavailable = 'provider_unavailable';
    case ConnectionFailed = 'connection_failed';
    case InvalidResponse = 'invalid_response';
}
