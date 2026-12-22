
<?php

use App\Http\Controllers\Api\AIModelController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\ProjectFileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'application' => 'SI Assistant AI',
        'message' => 'Backend API is running',
        'version' => '1.0.0',
    ]);
});

// Public authentication routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return response()->json([
            'success' => true,
            'user' => $request->user()->load('settings'),
        ]);
    });

    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/ai/models', [AIModelController::class, 'index']);

    Route::get('/projects', [ProjectController::class, 'index']);
    Route::post('/projects', [ProjectController::class, 'store']);
    Route::get('/projects/{project}', [ProjectController::class, 'show']);
    Route::put('/projects/{project}', [ProjectController::class, 'update']);
    Route::patch('/projects/{project}', [ProjectController::class, 'update']);
    Route::delete('/projects/{project}', [ProjectController::class, 'destroy']);

    Route::get('/projects/{project}/files', [ProjectFileController::class, 'index']);
    Route::post('/projects/{project}/files', [ProjectFileController::class, 'store']);
    Route::get('/projects/{project}/files/{projectFile}', [ProjectFileController::class, 'show']);
    Route::get('/projects/{project}/files/{projectFile}/download', [ProjectFileController::class, 'download']);
    Route::delete('/projects/{project}/files/{projectFile}', [ProjectFileController::class, 'destroy']);

    Route::scopeBindings()->group(function () {
        Route::get('/projects/{project}/conversations', [ConversationController::class, 'index']);
        Route::post('/projects/{project}/conversations', [ConversationController::class, 'store']);
        Route::get('/projects/{project}/conversations/{conversation}', [ConversationController::class, 'show']);
        Route::patch('/projects/{project}/conversations/{conversation}', [ConversationController::class, 'update']);
        Route::delete('/projects/{project}/conversations/{conversation}', [ConversationController::class, 'destroy']);
        Route::post('/projects/{project}/conversations/{conversation}/messages', [ConversationController::class, 'storeMessage']);
    });

});
