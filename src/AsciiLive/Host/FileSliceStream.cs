namespace AsciiLive.Host;

/// <summary>
/// Teil einer Datei als Datenstrom für WebView2. Gelesen wird erst beim Abholen, große Videos landen also nicht im Speicher.
/// WebView2 schließt den Strom nicht selbst, deshalb schließt er sich am Ende (Vorgabe der WebView2-Doku).
/// </summary>
public sealed class FileSliceStream : Stream
{
    private readonly FileStream _file;
    private readonly long _start;
    private long _pos;
    private bool _closed;

    public FileSliceStream(string path, long start, long length)
    {
        _file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete, 1 << 16);
        _start = start;
        Length = length;
    }

    public override bool CanRead => true;
    public override bool CanSeek => true;
    public override bool CanWrite => false;
    public override long Length { get; }
    public override long Position { get => _pos; set => _pos = Math.Clamp(value, 0, Length); }

    public override int Read(byte[] buffer, int offset, int count)
    {
        int want = (int)Math.Min(count, Length - _pos), n = 0;
        if (want > 0 && !_closed)
        {
            _file.Position = _start + _pos;
            n = _file.Read(buffer, offset, want);
            _pos += n;
        }
        if (n == 0 || _pos >= Length) Release();
        return n;
    }

    public override long Seek(long offset, SeekOrigin origin) =>
        Position = origin switch { SeekOrigin.Begin => offset, SeekOrigin.Current => _pos + offset, _ => Length + offset };

    private void Release()
    {
        if (_closed) return;
        _closed = true;
        _file.Dispose();
    }

    protected override void Dispose(bool disposing) { if (disposing) Release(); base.Dispose(disposing); }
    public override void Flush() { }
    public override void SetLength(long value) => throw new NotSupportedException();
    public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
}
