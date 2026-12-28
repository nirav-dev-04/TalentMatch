namespace TalentMatch.Application.Common;

public enum ErrorType
{
    Validation = 400,
    Unauthorized = 401,
    Forbidden = 403,
    NotFound = 404,
    Conflict = 409,
    Locked = 423,
    ServiceUnavailable = 503
}

public sealed record ServiceError(ErrorType Type, string Title, string Detail, IDictionary<string, string[]>? Errors = null);

public sealed class Result<T>
{
    public bool IsSuccess { get; }
    public T? Value { get; }
    public ServiceError? Error { get; }

    private Result(bool isSuccess, T? value, ServiceError? error)
    {
        IsSuccess = isSuccess;
        Value = value;
        Error = error;
    }

    public static Result<T> Success(T value) => new(true, value, null);

    public static Result<T> Failure(ErrorType type, string title, string detail, IDictionary<string, string[]>? errors = null)
        => new(false, default, new ServiceError(type, title, detail, errors));
}
