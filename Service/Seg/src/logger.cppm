export module logger;

import std;

// Interface
export {
  class logger
  {
  public:
    virtual ~logger() = default;

    virtual void info(std::string_view) const = 0;
    virtual void warn(std::string_view) const = 0;
    virtual void error(std::string_view) const = 0;

    virtual std::optional<std::string> get_additional_data(std::string_view) const = 0;
  };

  class request_logger final: public logger
  {
    std::string m_request_id;

  public:
    request_logger(std::string);

    void info(std::string_view) const override;
    void warn(std::string_view) const override;
    void error(std::string_view) const override;

    std::optional<std::string> get_additional_data(std::string_view) const override;
  };
}

// Implementation
using namespace std;
using namespace std::chrono;

request_logger::request_logger(string request_id)
  : m_request_id { move(request_id) }
{

}

void request_logger::info(string_view msg) const
{
    println("{} [INFO] request_id: {} msg: {}", system_clock::now(), m_request_id, msg);
}

void request_logger::warn(string_view msg) const
{
    println("{} [WARN] request_id: {} msg: {}", system_clock::now(), m_request_id, msg);
}

void request_logger::error(string_view msg) const
{
    println("{} [ERROR] request_id: {} msg: {}", system_clock::now(), m_request_id, msg);
}

optional<string> request_logger::get_additional_data(string_view key) const
{
    if (key == "request-id")
      return m_request_id;

    return nullopt;
}