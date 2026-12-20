<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AI\AIProviderRegistry;
use Illuminate\Http\JsonResponse;

class AIModelController extends Controller
{
    public function index(AIProviderRegistry $registry): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Katalog model AI berhasil diambil.',
            'data' => [
                'providers' => $registry->catalog(),
            ],
        ]);
    }
}
