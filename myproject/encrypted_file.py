#!C:\msys64\mingw64\bin\python.exe

import sys


def determine_type(value):
    try:
        int(value)
        return "целое число"
    except ValueError:
        pass
    try:
        float(value)
        return "дробное число"
    except ValueError:
        pass
    return "строка"


def main():
    args = sys.argv[1:]

    if not args:
        print("Не передано ни одного параметра")
        return

    for i, arg in enumerate(args, 1):
        param_type = determine_type(arg)
        print(f"Тип параметра {i} - {param_type}")


if __name__ == "__main__":
    main()